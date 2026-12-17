import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getListingContact, getGuestPostContact, getGuestBySlug } from "@/lib/db";
import { verifyCaptcha } from "@/lib/captcha";
import { MigrationPendingError, recordGuestPlayRequest } from "@/lib/mgp-engagement";
import { auth } from "@/lib/auth";
import { followListing } from "@/lib/mgp-follows";
import { revalidatePath } from "next/cache";
import { LEGACY_EVENT_ID, formatEventDates, getListingEvents, openEvents } from "@/lib/guest-events";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";

export async function POST(req: Request) {
  try {
    const { slug, kind, eventId, notify, teamName, tournament: rawTournament, parentName, playerName, position, email, phone, videoLink, message, website, _t, captchaToken } = await req.json();

    if (website) return NextResponse.json({ success: true });
    if (_t && Date.now() - _t < 3000) return NextResponse.json({ success: true });

    if (!(await verifyCaptcha(captchaToken))) {
      return NextResponse.json({ error: "Captcha verification failed" }, { status: 400 });
    }

    if (!slug || !parentName || !playerName || !position || !email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // kind "post" = a "team seeking players" community post; otherwise a guest opportunity listing.
    const isPost = kind === "post";
    const listing = isPost ? await getGuestPostContact(slug) : await getListingContact("guest", slug);
    if (isPost && !listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    // Listings with several open events: the parent picks one ("Which event?").
    let tournament = rawTournament;
    let event: { id: string; name: string } | null = null;
    let opp: Awaited<ReturnType<typeof getGuestBySlug>> = null;
    if (!isPost) {
      opp = await getGuestBySlug(slug);
      if (opp) {
        const open = openEvents(await getListingEvents(opp), opp.filledAt);
        if (open.length === 1 && open[0].id !== LEGACY_EVENT_ID) {
          event = { id: open[0].id, name: open[0].name };
        } else if (open.length >= 2) {
          const picked = open.find((e) => e.id === eventId);
          if (!picked) return NextResponse.json({ error: "Please choose which event." }, { status: 400 });
          event = { id: picked.id, name: picked.name };
          tournament = `${picked.name} (${formatEventDates(picked)})`;
        }
      }
    }
    const listingUrl = isPost
      ? `https://myguestplayers.com/guest-play/posts/${slug}`
      : `https://myguestplayers.com/guest-play/${slug}${event ? `#event-${event.id}` : ""}`;
    const h = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

    if (resend) {
      const to = listing?.email || NOTIFY_EMAIL;

      await resend.emails.send({
        from: "MyGuestPlayers <notifications@soccer-near-me.com>", // guest play is MyGuestPlayers (Neil 2026-12-17)
        to: [to],
        bcc: to !== NOTIFY_EMAIL ? [NOTIFY_EMAIL] : undefined,
        replyTo: email,
        subject: `Guest Player Request: ${playerName} for ${teamName} — ${tournament}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px;">
            <h2 style="color: #1a365d;">Guest Player Spot Request</h2>
            <p style="color: #666;">A player has requested a spot on your team for <strong>${h(tournament)}</strong>.</p>

            <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
              <tr><td style="padding: 8px 0; color: #666; width: 140px;">Team</td><td style="padding: 8px 0; font-weight: bold;">${h(teamName)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Tournament</td><td style="padding: 8px 0;">${h(tournament)}</td></tr>
              <tr style="border-top: 1px solid #eee;"><td style="padding: 8px 0; color: #666;">Parent / Guardian</td><td style="padding: 8px 0; font-weight: bold;">${h(parentName)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Player Name</td><td style="padding: 8px 0; font-weight: bold;">${h(playerName)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Position</td><td style="padding: 8px 0;">${h(position)}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Email</td><td style="padding: 8px 0;"><a href="mailto:${h(email)}">${h(email)}</a></td></tr>
              ${phone ? `<tr><td style="padding: 8px 0; color: #666;">Phone</td><td style="padding: 8px 0;">${h(phone)}</td></tr>` : ""}
              ${videoLink ? `<tr><td style="padding: 8px 0; color: #666;">Video / Highlights</td><td style="padding: 8px 0;"><a href="${h(videoLink)}">${h(videoLink)}</a></td></tr>` : ""}
            </table>

            ${message ? `<div style="background: #f7f7f7; padding: 16px; border-radius: 8px; margin: 16px 0;"><p style="color: #333; line-height: 1.6; margin: 0; white-space: pre-wrap;">${h(message)}</p></div>` : ""}

            <a href="${listingUrl}" style="display: inline-block; padding: 12px 24px; background: #DC373E; color: white; text-decoration: none; border-radius: 8px; margin-top: 16px;">View Listing</a>
          </div>
        `,
      });
    }

    // Count it for "N players have requested to play" (no personal data stored).
    await recordGuestPlayRequest(isPost ? "post" : "opportunity", slug, event?.id);
    revalidatePath(isPost ? `/guest-play/posts/${slug}` : `/guest-play/${slug}`);
    revalidatePath(isPost ? `/mgp/guest-play/posts/${slug}` : `/mgp/guest-play/${slug}`);

    // "Notify me when this team adds future events" (ticked by default in the form).
    let following: "confirmed" | "pending" | null = null;
    let followingSignedIn = false;
    if (notify && opp) {
      try {
        const session = await auth().catch(() => null);
        // Confirmed at once only for a signed-in user whose account email matches the form's email.
        const sameUser = !!session?.user?.id && (session.user.email || "").toLowerCase() === String(email).trim().toLowerCase();
        const r = await followListing(opp.id, String(email), sameUser ? session!.user!.id! : null);
        if (r) { following = r.confirmed ? "confirmed" : "pending"; followingSignedIn = sameUser; }
      } catch (err) {
        if (!(err instanceof MigrationPendingError)) console.error("[guest-request] follow failed", err);
      }
    }

    return NextResponse.json({ success: true, following, followingSignedIn, listingId: opp?.id });
  } catch {
    return NextResponse.json({ error: "Failed to send request" }, { status: 500 });
  }
}
