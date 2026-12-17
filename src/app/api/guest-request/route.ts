import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getListingContact, getGuestPostContact } from "@/lib/db";
import { verifyCaptcha } from "@/lib/captcha";
import { recordGuestPlayRequest } from "@/lib/mgp-engagement";
import { revalidatePath } from "next/cache";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";

export async function POST(req: Request) {
  try {
    const { slug, kind, teamName, tournament, parentName, playerName, position, email, phone, videoLink, message, website, _t, captchaToken } = await req.json();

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
    const listingUrl = isPost
      ? `https://www.soccer-near-me.com/guest-play/posts/${slug}`
      : `https://www.soccer-near-me.com/guest-play/${slug}`;

    if (resend) {
      const to = listing?.email || NOTIFY_EMAIL;

      await resend.emails.send({
        from: "Soccer Near Me <notifications@soccer-near-me.com>",
        to: [to],
        bcc: to !== NOTIFY_EMAIL ? [NOTIFY_EMAIL] : undefined,
        replyTo: email,
        subject: `Guest Player Request: ${playerName} for ${teamName} — ${tournament}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px;">
            <h2 style="color: #1a365d;">Guest Player Spot Request</h2>
            <p style="color: #666;">A player has requested a spot on your team for <strong>${tournament}</strong>.</p>

            <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
              <tr><td style="padding: 8px 0; color: #666; width: 140px;">Team</td><td style="padding: 8px 0; font-weight: bold;">${teamName}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Tournament</td><td style="padding: 8px 0;">${tournament}</td></tr>
              <tr style="border-top: 1px solid #eee;"><td style="padding: 8px 0; color: #666;">Parent / Guardian</td><td style="padding: 8px 0; font-weight: bold;">${parentName}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Player Name</td><td style="padding: 8px 0; font-weight: bold;">${playerName}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Position</td><td style="padding: 8px 0;">${position}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Email</td><td style="padding: 8px 0;"><a href="mailto:${email}">${email}</a></td></tr>
              ${phone ? `<tr><td style="padding: 8px 0; color: #666;">Phone</td><td style="padding: 8px 0;">${phone}</td></tr>` : ""}
              ${videoLink ? `<tr><td style="padding: 8px 0; color: #666;">Video / Highlights</td><td style="padding: 8px 0;"><a href="${videoLink}">${videoLink}</a></td></tr>` : ""}
            </table>

            ${message ? `<div style="background: #f7f7f7; padding: 16px; border-radius: 8px; margin: 16px 0;"><p style="color: #333; line-height: 1.6; margin: 0; white-space: pre-wrap;">${message}</p></div>` : ""}

            <a href="${listingUrl}" style="display: inline-block; padding: 12px 24px; background: #DC373E; color: white; text-decoration: none; border-radius: 8px; margin-top: 16px;">View Listing</a>
          </div>
        `,
      });
    }

    // Count it for "N players have requested to play" (no personal data stored).
    await recordGuestPlayRequest(isPost ? "post" : "opportunity", slug);
    revalidatePath(isPost ? `/guest-play/posts/${slug}` : `/guest-play/${slug}`);
    revalidatePath(isPost ? `/mgp/guest-play/posts/${slug}` : `/mgp/guest-play/${slug}`);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to send request" }, { status: 500 });
  }
}
