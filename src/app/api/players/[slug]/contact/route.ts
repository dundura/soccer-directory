import { NextResponse } from "next/server";
import { holdTo } from "@/lib/held-senders";
import { Resend } from "resend";
import { getListingContact, getPlayerContactAvailability } from "@/lib/db";
import { verifyCaptcha } from "@/lib/captcha";
import { playerProfileInquiryHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";

const BLOCKED_EMAILS: string[] = ["dan.stitchkrafts@gmail.com", "fabien@soccer-pass.com"];

type Props = { params: Promise<{ slug: string }> };

export async function POST(req: Request, { params }: Props) {
  try {
    const { slug } = await params;
    const { name, email, team, message, captchaToken } = await req.json();

    // Blocked senders
    if (email && BLOCKED_EMAILS.includes(String(email).toLowerCase())) {
      return NextResponse.json({ success: true }); // silently discard
    }

    if (!(await verifyCaptcha(captchaToken))) {
      return NextResponse.json({ error: "Captcha verification failed" }, { status: 400 });
    }

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if ((await getPlayerContactAvailability(slug)) === false) {
      return NextResponse.json({ error: "This player is not accepting messages right now." }, { status: 403 });
    }

    const listing = await getListingContact("player", slug);
    if (!listing) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }

    if (resend) {
      const to = holdTo(email, listing.email || NOTIFY_EMAIL);

      await sendWithDailyBcc(resend, "snm-contact:player", {
        from: "Soccer Near Me <notifications@soccer-near-me.com>",
        to: [to],
        replyTo: email,
        subject: `New inquiry for player profile: ${listing.name}`,
        html: playerProfileInquiryHtml({
          playerName: listing.name, senderName: String(name), senderEmail: String(email), team: team ? String(team) : "", message: String(message),
          profileUrl: `https://www.soccer-near-me.com/players/${slug}`, subject: `New inquiry for player profile: ${listing.name}`,
        }),
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
