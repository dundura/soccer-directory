import { NextResponse } from "next/server";
import { Resend } from "resend";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { createGuestPost, getGuestPosts, getUserPlayerProfiles, getUserByEmail, getTeamById, createTeamFromListing, type GuestPostInput } from "@/lib/db";
import { checkOptionalHttpUrl } from "@/lib/safe-url";
import { AGE_GROUPS, GENDERS, LIMITS, LISTING_KINDS, type ListingKind } from "@/lib/guest-community";
import { listingTextError } from "@/lib/listing-text";
import { engagementSchemaReady, MigrationPendingError, setPostExtras } from "@/lib/mgp-engagement";
import { alertSubscribersAboutListing } from "@/lib/mgp-alerts";
import { splitLocation } from "@/lib/guest-community";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { isMgpAvatarId, isOwnUploadUrl } from "@/lib/mgp-avatars";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") || undefined;
    const posts = await getGuestPosts(category);
    return NextResponse.json(posts);
  } catch {
    return NextResponse.json({ error: "Failed to fetch posts" }, { status: 500 });
  }
}

function esc(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function text(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  let raw: Record<string, unknown>;
  try {
    raw = await req.json();
  } catch {
    return bad("Invalid request");
  }

  // Community listing: { listingType: "player" | "team", ...fields }.
  // Legacy forum post: { title, category, body } (still accepted).
  const kind = raw.listingType as ListingKind | undefined;
  const isListing = kind === "player" || kind === "team";
  const tooLong = listingTextError({ title: raw.title, description: raw.body });
  if (tooLong) return bad(tooLong);
  const title = text(raw.title, LIMITS.title);
  const body = text(raw.body, LIMITS.body);
  const category = isListing ? LISTING_KINDS[kind].category : text(raw.category, 60);
  if (!title || !category || !body) return bad("Please add a title and a description.");

  let input: GuestPostInput = { title, category, body };

  if (isListing) {
    const ageGroup = text(raw.ageGroup, 20);
    const gender = text(raw.gender, 20);
    const location = text(raw.location, LIMITS.location);
    if (!ageGroup || !gender || !location) return bad("Age group, gender and location are required.");
    if (!AGE_GROUPS.includes(ageGroup)) return bad("Please choose an age group from the list.");
    if (!GENDERS.includes(gender)) return bad("Please choose a gender from the list.");

    const video = checkOptionalHttpUrl(raw.videoUrl);
    if (!video.ok) return bad("Highlight video link must be a full http:// or https:// URL.");
    const site = checkOptionalHttpUrl(typeof raw.websiteUrl === "string" && raw.websiteUrl.trim() && !/^https?:\/\//i.test(raw.websiteUrl.trim()) ? `https://${raw.websiteUrl.trim()}` : raw.websiteUrl);
    if (!site.ok) return bad("Website must be a web address, like www.yourteam.com.");
    const original = checkOptionalHttpUrl(raw.originalPostUrl);
    if (!original.ok) return bad("Original post link must be a full http:// or https:// URL.");

    const photos: string[] = [];
    if (raw.photos !== undefined && raw.photos !== null) {
      if (!Array.isArray(raw.photos) || raw.photos.length > LIMITS.photos) return bad(`Up to ${LIMITS.photos} photos.`);
      for (const p of raw.photos) {
        const r = checkOptionalHttpUrl(p);
        if (!r.ok || !r.value) return bad("One of the photos has an invalid link. Please upload it again.");
        photos.push(r.value);
      }
    }

    // Player posts: a photo uploaded here, or the male/female avatar picked (Neil 2026-12-23).
    // A photo wins and clears the avatar; anything else (other links, paths) is refused.
    let avatarId: string | null = null;
    if (kind === "player") {
      if (photos.length) {
        if (!photos.every(isOwnUploadUrl)) return bad("Please upload the player photo again.");
      } else if (isMgpAvatarId(raw.avatarId)) avatarId = raw.avatarId;
      else return bad("Choose an avatar or upload a photo.");
    }

    // A profile can only be attached by its owner, and only to a player post.
    let playerProfileId: string | null = null;
    if (kind === "player" && typeof raw.playerProfileId === "string" && raw.playerProfileId) {
      const mine = await getUserPlayerProfiles(session.user.id);
      if (!mine.some((p) => p.id === raw.playerProfileId)) return bad("That player profile is not on your account.");
      playerProfileId = raw.playerProfileId;
    }

    input = {
      ...input,
      ageGroup, gender, location,
      position: text(raw.position, LIMITS.short) || null,
      eventName: text(raw.eventName, LIMITS.short) || null,
      eventDates: text(raw.eventDates, LIMITS.short) || null,
      level: text(raw.level, LIMITS.short) || null,
      photos,
      videoUrl: video.value,
      originalPostUrl: original.value,
      websiteUrl: kind === "team" ? site.value : null,
      playerProfileId,
      avatarId,
      tryout: raw.tryout === true,
      parentName: typeof raw.parentName === "string" ? raw.parentName.trim().slice(0, 80) || null : null,
      playerName: typeof raw.playerName === "string" ? raw.playerName.trim().slice(0, 80) || null : null,
      parentEmail: typeof raw.parentEmail === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.parentEmail.trim()) ? raw.parentEmail.trim().slice(0, 200) : null,
      birthMonth: ["January","February","March","April","May","June","July","August","September","October","November","December"].includes(String(raw.birthMonth)) ? String(raw.birthMonth) : null,
    };
  }

  // Optional last day (YYYY-MM-DD) after which the listing leaves the board.
  const endsAt = typeof raw.endsAt === "string" && raw.endsAt ? raw.endsAt : null;
  if (endsAt && !/^\d{4}-\d{2}-\d{2}$/.test(endsAt)) return bad("End date must be a date.");

  // Admin quick-add: typed by an admin with the poster's permission, attributed to MyGuestPlayers.
  const addedByAdmin = raw.addedByAdmin === true;
  if (addedByAdmin) {
    const me = session.user.email ? await getUserByEmail(session.user.email) : null;
    if (me?.role !== "admin") return NextResponse.json({ error: "Admins only" }, { status: 403 });
    if (!isListing || !input.originalPostUrl) return bad("Add the link to the original post.");
    if (raw.permission !== true) return bad("Confirm you have the poster's permission.");
    if (!(await engagementSchemaReady())) return bad("Quick add is not switched on yet (database update pending).");
  }

  // One team, two sites (Neil 2026-12-17): a team listing links to the team's Soccer Near Me page.
  // Picked from the list -> that team; typed new -> its page is made now from the same form.
  if (isListing && kind === "team" && !addedByAdmin) {
    const pickedId = typeof raw.teamId === "string" ? raw.teamId : "";
    const teamName = text(raw.teamName, 120);
    const picked = pickedId ? await getTeamById(pickedId) : null;
    if (picked) input.teamId = picked.id;
    else if (teamName) {
      try {
        const made = await createTeamFromListing({ name: teamName, state: input.location || "", ageGroup: input.ageGroup || "", gender: input.gender || "", logo: input.photos?.[0] || null }, session.user.id);
        input.teamId = made.id;
      } catch (e) { console.error("team page from listing failed", e); }
    }
  }

  try {
    const slug = await createGuestPost(input, session.user.id);
    if (endsAt || addedByAdmin) {
      await setPostExtras(slug, { endsAt, addedByAdmin }).catch((e) => {
        if (!(e instanceof MigrationPendingError)) console.error("post extras failed", e);
      });
    }
    if (isListing) {
      const where = splitLocation(input.location);
      await alertSubscribersAboutListing({
        kind, title, url: `${MGP_ORIGIN}/guest-play/posts/${slug}`,
        ageGroup: input.ageGroup || undefined, gender: input.gender || undefined, state: where.state, city: where.city,
      });
    }

    if (resend) {
      await resend.emails.send({
        from: "Soccer Near Me <notifications@soccer-near-me.com>",
        to: NOTIFY_EMAIL,
        subject: `New Guest Player Post: ${title}`,
        replyTo: session.user.email || undefined, // reply goes to the poster (Neil 2026-12-17)
        html: `
          <div style="font-family:sans-serif;max-width:600px;">
            <h2 style="color:#1a365d;">New Guest Player Post</h2>
            <table style="width:100%;border-collapse:collapse;margin:16px 0;">
              <tr><td style="padding:8px 0;color:#666;width:100px;">Title</td><td style="padding:8px 0;font-weight:bold;">${esc(title)}</td></tr>
              <tr><td style="padding:8px 0;color:#666;">Category</td><td style="padding:8px 0;">${esc(category)}</td></tr>
              ${input.ageGroup ? `<tr><td style="padding:8px 0;color:#666;">Details</td><td style="padding:8px 0;">${esc([input.ageGroup, input.gender, input.location].join(" · "))}</td></tr>` : ""}
              <tr><td style="padding:8px 0;color:#666;">Author</td><td style="padding:8px 0;">${esc(session.user.name)}</td></tr>
              <tr><td style="padding:8px 0;color:#666;">Email</td><td style="padding:8px 0;">${esc(session.user.email || "")}${input.parentEmail && input.parentEmail !== session.user.email ? ` (listing contact: ${esc(input.parentEmail)})` : ""}</td></tr>
            </table>
            <div style="background:#f7f7f7;padding:16px;border-radius:8px;margin:16px 0;">
              <p style="color:#333;line-height:1.6;margin:0;">${esc(body.substring(0, 500))}</p>
            </div>
            <a href="${MGP_ORIGIN}/guest-play/posts/${slug}" style="display:inline-block;padding:12px 24px;background:#DC373E;color:white;text-decoration:none;border-radius:8px;">View Post</a>
          </div>
        `,
      }).catch(() => {});
    }

    revalidatePath("/guest-play");
    return NextResponse.json({ success: true, slug });
  } catch (err) {
    console.error("guest post create failed", err);
    return NextResponse.json({ error: "Failed to create post" }, { status: 500 });
  }
}
