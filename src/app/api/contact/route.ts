import { NextResponse } from "next/server";
import { holdTo } from "@/lib/held-senders";
import { Resend } from "resend";
import { getListingContact, getGuestPostContact, getPlayerContactAvailability } from "@/lib/db";
import { verifyCaptcha } from "@/lib/captcha";
import { listingInquiryHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";

const BLOCKED_DOMAINS = ["soccerclubhq.com"];
const BLOCKED_EMAILS: string[] = ["dan.stitchkrafts@gmail.com", "fabien@soccer-pass.com"];

const TYPE_LABELS: Record<string, string> = {
  club: "Club", team: "Team", trainer: "Trainer", camp: "Camp",
  guest: "Guest Play Opportunity", tournament: "Tournament", futsal: "Futsal Team",
  player: "Player Profile", guestpost: "Guest Play Listing", service: "Product / Service",
  soccerbook: "Book", photovideo: "Photo & Video Service",
  tryout: "Tryout", specialevent: "Special Event", recruiter: "College Recruiting Advisor",
  scrimmage: "Scrimmage",
};

const TYPE_PATHS: Record<string, string> = {
  club: "clubs", team: "teams", trainer: "trainers", camp: "camps",
  guest: "guest-play", tournament: "tournaments", futsal: "futsal",
  player: "players", guestpost: "guest-play/posts", service: "services",
  soccerbook: "books-and-authors", photovideo: "photo-video-services",
  tryout: "tryouts", specialevent: "special-events", recruiter: "college-recruiting",
  scrimmage: "scrimmages",
};

export async function POST(req: Request) {
  try {
    const { type, slug, senderName, senderEmail, message, videoUrl, website, _t, captchaToken, eventTitle } = await req.json();
    // Optional: the event a club/team profile visitor is asking about (inline event contact form). The E17 email
    // escapes it.
    const aboutEvent = typeof eventTitle === "string" ? eventTitle.trim().slice(0, 200) : "";

    // Honeypot check — bots fill hidden fields
    if (website) {
      return NextResponse.json({ success: true }); // silently discard
    }

    // Blocked senders
    if (senderEmail) {
      const domain = senderEmail.split("@")[1]?.toLowerCase();
      if (BLOCKED_EMAILS.includes(senderEmail.toLowerCase()) || BLOCKED_DOMAINS.includes(domain)) {
        return NextResponse.json({ success: true }); // silently discard
      }
    }

    // Time-based check — reject if submitted in under 3 seconds
    if (_t && Date.now() - _t < 3000) {
      return NextResponse.json({ success: true }); // silently discard
    }

    // Captcha verification
    if (!(await verifyCaptcha(captchaToken))) {
      return NextResponse.json({ error: "Captcha verification failed" }, { status: 400 });
    }

    if (!type || !slug || !senderName || !senderEmail || !message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Youth player contact: refuse when the parent/guardian has switched messages off.
    // Enforced here, not only by the greyed-out button, so a direct POST is refused too.
    if (type === "player" && (await getPlayerContactAvailability(slug)) === false) {
      return NextResponse.json({ error: "This player is not accepting messages right now." }, { status: 403 });
    }

    let listing: { name: string; email: string | null; userId: string } | null;
    if (type === "guestpost") {
      const post = await getGuestPostContact(slug);
      if (post && !post.available) {
        return NextResponse.json({ error: "This player is not accepting messages right now." }, { status: 403 });
      }
      listing = post;
    } else {
      listing = await getListingContact(type, slug);
    }
    // Book pages linked to /contact/service/<slug> until 2026-09-15, and those
    // links are already shared; look the slug up as a book before giving up.
    if (!listing && type === "service") listing = await getListingContact("soccerbook", slug);
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    const label = TYPE_LABELS[type] || type;
    // Guest play messages are MyGuestPlayers: its name, and links back to myguestplayers.com (Neil 2026-12-17).
    const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").toLowerCase();
    const isMgp = type === "guestpost" || ((type === "guest" || type === "player") && host.endsWith("myguestplayers.com"));
    const siteName = isMgp ? "MyGuestPlayers" : "Soccer Near Me";
    const listingUrl = `${isMgp ? "https://myguestplayers.com" : "https://www.soccer-near-me.com"}/${TYPE_PATHS[type] || type}/${slug}`;

    if (resend) {
      const to = holdTo(senderEmail, listing.email || NOTIFY_EMAIL);

      await sendWithDailyBcc(resend, aboutEvent ? "snm-contact:listing-event" : "snm-contact:listing", {
        from: `${siteName} <notifications@soccer-near-me.com>`,
        to: [to],
        replyTo: senderEmail,
        subject: aboutEvent ? `New inquiry for ${listing.name}: ${eventTitle.replace(/\s+/g, " ").trim().slice(0, 120)}` : `New inquiry for ${listing.name} (${label})`,
        html: listingInquiryHtml({
          brand: isMgp ? "mgp" : "snm", type, listingName: listing.name, senderName: String(senderName), senderEmail: String(senderEmail),
          message: String(message), eventTitle: aboutEvent, videoUrl, listingUrl,
          subject: aboutEvent ? `New inquiry for ${listing.name}: ${eventTitle.replace(/\s+/g, " ").trim().slice(0, 120)}` : `New inquiry for ${listing.name} (${label})`,
        }),
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
