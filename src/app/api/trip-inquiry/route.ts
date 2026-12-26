import { NextResponse } from "next/server";
import { holdTo } from "@/lib/held-senders";
import { Resend } from "resend";
import { getListingContact } from "@/lib/db";
import { verifyCaptcha } from "@/lib/captcha";
import { tripInquiryHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";

export async function POST(req: Request) {
  try {
    const { slug, tripName, destination, parentName, playerName, email, phone, playerAge, message, website, _t, captchaToken } = await req.json();

    if (website) return NextResponse.json({ success: true });
    if (_t && Date.now() - _t < 3000) return NextResponse.json({ success: true });

    if (!(await verifyCaptcha(captchaToken))) {
      return NextResponse.json({ error: "Captcha verification failed" }, { status: 400 });
    }

    if (!slug || !parentName || !playerName || !email) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const listing = await getListingContact("trip", slug);
    const listingUrl = `https://www.soccer-near-me.com/international-trips/${slug}`;

    if (resend) {
      const to = holdTo(email, listing?.email || NOTIFY_EMAIL);

      await sendWithDailyBcc(resend, "snm-trip-inquiry", {
        from: "Soccer Near Me <notifications@soccer-near-me.com>",
        to: [to],
        replyTo: email,
        subject: `Trip Inquiry: ${playerName} for ${tripName} — ${destination}`,
        html: tripInquiryHtml({
          parentName: String(parentName), playerName: String(playerName), tripName: String(tripName || listing?.name || "your trip"), destination: destination ? String(destination) : "",
          email: String(email), phone: phone ? String(phone) : "", playerAge: playerAge ? String(playerAge) : "", message: message ? String(message) : "",
          listingUrl, subject: `Trip Inquiry: ${playerName} for ${tripName} — ${destination}`,
        }),
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to send inquiry" }, { status: 500 });
  }
}
