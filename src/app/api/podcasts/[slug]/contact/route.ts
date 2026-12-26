import { NextResponse } from "next/server";
import { holdTo } from "@/lib/held-senders";
import { Resend } from "resend";
import { getListingContact } from "@/lib/db";
import { verifyCaptcha } from "@/lib/captcha";
import { socialContactHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";

type Props = { params: Promise<{ slug: string }> };

export async function POST(req: Request, { params }: Props) {
  try {
    const { slug } = await params;
    const { name, email, topic, message, captchaToken } = await req.json();

    if (!(await verifyCaptcha(captchaToken))) {
      return NextResponse.json({ error: "Captcha verification failed" }, { status: 400 });
    }

    if (!name || !email || !message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const listing = await getListingContact("podcast", slug);
    if (!listing) {
      return NextResponse.json({ error: "Podcast not found" }, { status: 404 });
    }

    if (resend) {
      const to = holdTo(email, listing.email || NOTIFY_EMAIL);

      await sendWithDailyBcc(resend, "snm-contact:podcast", {
        from: "Soccer Near Me <notifications@soccer-near-me.com>",
        to: [to],
        replyTo: email,
        subject: `Guest request for podcast: ${listing.name}`,
        html: socialContactHtml("podcast", {
          listingName: listing.name, senderName: String(name), senderEmail: String(email), topic: topic ? String(topic) : "", message: String(message),
          listingUrl: `https://www.soccer-near-me.com/podcasts/${slug}`, subject: `Guest request for podcast: ${listing.name}`,
        }),
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
