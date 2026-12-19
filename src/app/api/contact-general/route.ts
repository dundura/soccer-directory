import { NextResponse } from "next/server";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";

const BLOCKED_DOMAINS = ["soccerclubhq.com", "agent.qq.com"];
const BLOCKED_EMAILS: string[] = ["fabien@soccer-pass.com"];
const BLOCKED_PHRASES = ["calendariodellavvento", "calendario dell'avvento"];

export async function POST(req: Request) {
  try {
    const { name, email, subject, message, website } = await req.json();

    // Honeypot: the hidden "website" field is invisible to people, so only bots fill it in
    if (website) {
      return NextResponse.json({ success: true }); // silently discard
    }

    if (!name || !email || !subject || !message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const domain = email.split("@")[1]?.toLowerCase() ?? "";
    const text = `${name} ${subject} ${message}`.toLowerCase();
    if (
      BLOCKED_EMAILS.includes(email.toLowerCase()) ||
      BLOCKED_DOMAINS.some((d) => domain === d || domain.endsWith(`.${d}`)) ||
      BLOCKED_PHRASES.some((p) => text.includes(p))
    ) {
      return NextResponse.json({ success: true }); // silently discard
    }

    if (resend) {
      await resend.emails.send({
        from: "Soccer Near Me <notifications@soccer-near-me.com>",
        to: [NOTIFY_EMAIL],
        replyTo: email,
        subject: `Contact Form: ${subject}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px;">
            <h2 style="color: #1a365d;">New Contact Form Submission</h2>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
              <tr><td style="padding: 8px 0; color: #666; width: 120px;">Name</td><td style="padding: 8px 0; font-weight: bold;">${name}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Email</td><td style="padding: 8px 0;"><a href="mailto:${email}">${email}</a></td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Subject</td><td style="padding: 8px 0;">${subject}</td></tr>
            </table>
            <div style="background: #f7f7f7; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p style="color: #333; line-height: 1.6; margin: 0; white-space: pre-wrap;">${message}</p>
            </div>
          </div>
        `,
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to send message" }, { status: 500 });
  }
}
