import { NextResponse } from "next/server";
import { holdTo } from "@/lib/held-senders";
import { auth } from "@/lib/auth";
import { MigrationPendingError } from "@/lib/mgp-engagement";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { quickPostReplyHtml } from "@/lib/e17-emails/emails";
import { contactAllowed, getQuickPost, getQuickPostOwnerEmail, recordQuickPostContact, revalidateQuickPosts } from "@/lib/mgp-quick-posts";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// "Contact" on a Quick Post: emails the poster's account with Reply-To set to the sender,
// so they carry on by email. The poster's address is never sent to the browser.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) return bad("Please sign in to send a message.", 401);
  let raw: Record<string, unknown>;
  try { raw = await req.json(); } catch { return bad("Invalid request"); }
  if (raw.website) return NextResponse.json({ success: true }); // honeypot

  const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 80) : "";
  const email = typeof raw.email === "string" ? raw.email.trim().slice(0, 254) : "";
  const message = typeof raw.message === "string" ? raw.message.trim() : "";
  if (!name) return bad("Add your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Please enter a valid email address.");
  if (!message) return bad("Write a short message.");
  if (message.length > 1000) return bad("Keep your message to 1000 characters.");

  try {
    const post = await getQuickPost(id);
    if (!post || post.filledAt || new Date(post.expiresAt) <= new Date()) return bad("This post is no longer taking messages.", 404);
    if (post.userId === session.user.id) return bad("This is your own post.");
    const allowed = await contactAllowed(post.id, session.user.id);
    if (!allowed.ok) return bad(allowed.reason, 429);

    const owner = await getQuickPostOwnerEmail(post);
    const to = owner ? holdTo(email, owner) : owner;
    if (!to) return bad("This poster can't be reached right now.", 404);
    const link = `${MGP_ORIGIN}/quick-posts/${post.id}`;
    const subject = `MyGuestPlayers: ${name} replied to your Quick Post`;
    const html = quickPostReplyHtml({ name, postTitle: post.title, message, postUrl: link, subject });

    const key = process.env.RESEND_API_KEY;
    if (!key) {
      // Local/test: no email provider configured, so nothing is sent.
      console.log(`[quick-posts] email relay MOCK (RESEND_API_KEY not set): post=${post.id} replyTo=${email} subject="${subject}"`);
    } else {
      const { Resend } = await import("resend");
      await sendWithDailyBcc(new Resend(key), "mgp-contact:quick-post", { from: "MyGuestPlayers <notifications@soccer-near-me.com>", to, /* Neil: first inquiry of the day BCC (daily-bcc, 2026-12-25) */ replyTo: email, subject, html });
    }
    await recordQuickPostContact(post.id, session.user.id);
    revalidateQuickPosts();
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof MigrationPendingError) return bad("Quick Posts are not switched on yet.", 503);
    console.error("quick post contact failed", err);
    return bad("Could not send your message.", 500);
  }
}
