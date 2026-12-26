import { NextResponse } from "next/server";
import { holdTo } from "@/lib/held-senders";
import { Resend } from "resend";
import { getListingContact, getGuestPostContact, getGuestBySlug } from "@/lib/db";
import { verifyCaptcha } from "@/lib/captcha";
import { guestRequestHtml } from "@/lib/e17-emails/emails";
import { MigrationPendingError, recordGuestPlayRequest } from "@/lib/mgp-engagement";
import { auth } from "@/lib/auth";
import { followListing } from "@/lib/mgp-follows";
import { revalidatePath } from "next/cache";
import { LEGACY_EVENT_ID, formatEventDates, getListingEvents, openEvents } from "@/lib/guest-events";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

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

    if (resend) {
      const to = holdTo(email, listing?.email || NOTIFY_EMAIL);

      await sendWithDailyBcc(resend, "mgp-guest-player-request", {
        from: "MyGuestPlayers <notifications@soccer-near-me.com>", // guest play is MyGuestPlayers (Neil 2026-12-17)
        to: [to],
        replyTo: email,
        subject: `Guest Player Request: ${playerName} for ${teamName} — ${tournament}`,
        html: guestRequestHtml({
          parentName: String(parentName), playerName: String(playerName), position: String(position), teamName: teamName ? String(teamName) : "",
          tournament: tournament ? String(tournament) : "", email: String(email), phone: phone ? String(phone) : "", videoLink: videoLink ? String(videoLink) : "",
          message: message ? String(message) : "", listingUrl, subject: `Guest Player Request: ${playerName} for ${teamName} — ${tournament}`,
        }),
      });
    }

    // Listings we added from the Facebook group have no account behind them: Neil passes the request to the coach,
    // so the parent gets this standard note from Megan (Neil 2026-12-26).
    if (resend && isPost && listing && "addedByAdmin" in listing && listing.addedByAdmin) {
      const first = String(parentName).trim().split(/\s+/)[0] || "there";
      const team = String(teamName || "").trim() || "the team";
      const when = String(tournament || "").trim();
      const esc = (v: string) => v.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]!));
      await resend.emails.send({
        from: "Megan Chambers <megan@soccer-near-me.com>",
        to: [String(email)],
        bcc: [NOTIFY_EMAIL],
        replyTo: "megan@anytime-soccer.com",
        subject: "We passed your guest player request to the coach",
        html: `<div style="font:16px/24px Arial,sans-serif;color:#0F3154"><p>Hi ${esc(first)},</p><p>Thanks for requesting a spot for your player on MyGuestPlayers.</p><p>We've passed your phone number and email to the coach of ${esc(team)}${when ? ` (${esc(when)})` : ""}, so you may hear from them soon.</p><p>In the meantime, you can find more guest spots for your player at <a href="https://www.myguestplayers.com/">https://www.myguestplayers.com/</a></p><p>Good luck,<br>Megan Chambers<br>MyGuestPlayers</p></div>`,
      }).catch((err) => console.error("[guest-request] parent note failed", err));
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
