import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getGuestPostBySlug, incrementGuestPostViewCount, deleteGuestPost, getUserByEmail } from "@/lib/db";
import { neon } from "@neondatabase/serverless";
import { revalidatePath } from "next/cache";
import { AGE_GROUPS, LIMITS } from "@/lib/guest-community";
import { isMgpAvatarId, isOwnUploadUrl } from "@/lib/mgp-avatars";

const sql = neon(process.env.DATABASE_URL!);

/** Owner (or admin) of a post, else null. */
async function ownerPost(slug: string) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const rows = await sql`SELECT * FROM guest_posts WHERE slug = ${slug} LIMIT 1`;
  const r = rows[0];
  if (!r) return null;
  if (r.user_id !== session.user.id) {
    const u = session.user.email ? await getUserByEmail(session.user.email) : null;
    if (u?.role !== "admin") return null;
  }
  return r;
}

type Props = { params: Promise<{ slug: string }> };

export async function GET(req: Request, { params }: Props) {
  const { slug } = await params;
  // ?edit=1: the owner's own copy, with the private parent fields, for the edit form.
  if (new URL(req.url).searchParams.get("edit") === "1") {
    const r = await ownerPost(slug);
    if (!r) return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    let photos: string[] = [];
    try { photos = r.photos ? (typeof r.photos === "string" ? JSON.parse(r.photos) : r.photos) : []; } catch { photos = []; }
    return NextResponse.json({
      kind: r.category === "Looking for Team" ? "player" : "team", title: r.title || "", body: r.body || "",
      ageGroup: r.age_group || "", birthMonth: r.birth_month || "", gender: r.gender || "", location: r.location || "", position: r.position || "",
      eventName: r.event_name || "", eventDates: r.event_dates || "", level: r.level || "", videoUrl: r.video_url || "", originalPostUrl: r.original_post_url || "", websiteUrl: r.website_url || "",
      playerName: r.player_name || "", parentName: r.parent_name || "", parentEmail: r.contact_email || "", photos,
      avatarId: isMgpAvatarId(r.avatar_id) ? r.avatar_id : "",
    });
  }
  try {
    const post = await getGuestPostBySlug(slug);
    if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
    await incrementGuestPostViewCount(slug);
    return NextResponse.json(post);
  } catch {
    return NextResponse.json({ error: "Failed to fetch post" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: Props) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { slug } = await params;
  const post = await getGuestPostBySlug(slug);
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 });
  const deleted = await deleteGuestPost(post.id, session.user.id);
  if (!deleted) return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  return NextResponse.json({ success: true });
}

/** Owner edits their post (Neil 2026-12-17: players need a way to edit). */
export async function PATCH(req: Request, { params }: Props) {
  const { slug } = await params;
  const r = await ownerPost(slug);
  if (!r) return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  const raw = await req.json().catch(() => ({}));
  const t = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
  const isPlayer = r.category === "Looking for Team";
  const ageGroup = t(raw.ageGroup, 20), gender = t(raw.gender, 20), location = t(raw.location, LIMITS.location);
  const title = isPlayer ? (t(raw.playerName, LIMITS.title) || t(raw.title, LIMITS.title)) : t(raw.title, LIMITS.title);
  const body = t(raw.body, LIMITS.body);
  if (!title || !body) return NextResponse.json({ error: "Please add a name and a description." }, { status: 400 });
  if (!ageGroup || !gender || !location) return NextResponse.json({ error: "Birth year, gender and state are required." }, { status: 400 });
  if (!AGE_GROUPS.includes(ageGroup)) return NextResponse.json({ error: "Please choose a birth year from the list." }, { status: 400 });
  const email = t(raw.parentEmail, 200);
  if (isPlayer && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Add the parent or guardian email." }, { status: 400 });
  const video = t(raw.videoUrl, 500);
  if (video && !/^https?:\/\//i.test(video)) return NextResponse.json({ error: "Enter a full video link starting with https://" }, { status: 400 });
  let site = t(raw.websiteUrl, 300);
  if (site && !/^https?:\/\//i.test(site)) site = `https://${site}`;
  if (site && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(site)) return NextResponse.json({ error: "Website must be a web address, like www.yourteam.com." }, { status: 400 });
  const photos = Array.isArray(raw.photos) ? raw.photos.filter((x: unknown) => typeof x === "string" && /^https:\/\//.test(x)).slice(0, LIMITS.photos) : [];
  // Player posts (Neil 2026-12-23): photos must be our own uploads or ones already on this post;
  // with no photo the male/female avatar is required (older posts with neither are asked here).
  // A photo clears the avatar; picking an avatar replaces the photo. One UPDATE, so the old image stays until it saves.
  let avatarId: string | null = null;
  if (isPlayer) {
    let saved: string[] = [];
    try { saved = r.photos ? (typeof r.photos === "string" ? JSON.parse(r.photos) : r.photos) : []; } catch { saved = []; }
    if (Array.isArray(raw.photos) && raw.photos.some((x: unknown) => !(isOwnUploadUrl(x) || (typeof x === "string" && saved.includes(x)))))
      return NextResponse.json({ error: "Please upload the player photo again." }, { status: 400 });
    if (!photos.length) {
      if (!isMgpAvatarId(raw.avatarId)) return NextResponse.json({ error: "Choose an avatar or upload a photo." }, { status: 400 });
      avatarId = raw.avatarId;
    }
  }
  await sql`UPDATE guest_posts SET title = ${title}, body = ${body}, age_group = ${ageGroup}, gender = ${gender}, location = ${location},
    position = ${t(raw.position, LIMITS.short) || null}, photos = ${photos.length ? JSON.stringify(photos) : null},
    video_url = ${video || null}, website_url = ${isPlayer ? null : site || null}, birth_month = ${t(raw.birthMonth, 20) || null}, player_name = ${isPlayer ? t(raw.playerName, 80) || null : r.player_name},
    parent_name = ${isPlayer ? t(raw.parentName, 80) || null : r.parent_name}, contact_email = ${isPlayer ? email : r.contact_email},
    avatar_id = ${isPlayer ? avatarId : r.avatar_id ?? null},
    updated_at = NOW() WHERE id = ${r.id as string}`;
  revalidatePath(`/guest-play/posts/${slug}`);
  revalidatePath("/guest-play"); revalidatePath("/browse");
  return NextResponse.json({ slug });
}
