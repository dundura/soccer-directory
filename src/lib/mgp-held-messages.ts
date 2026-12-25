// First messages on MyGuestPlayers wait for Neil's approval (Neil 2026-12-17). Server only.
// Table: migrations/add_mgp_held_messages.sql.
import { randomUUID } from "crypto";
import { Resend } from "resend";
import { neon } from "@neondatabase/serverless";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const sql = neon(process.env.DATABASE_URL!);

const NOTIFY_EMAIL = "neil@anytime-soccer.com";
const esc = (s: string) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Contact types on MyGuestPlayers whose first message is held. */
export const HELD_TYPES = ["guestpost", "guest", "player"];

export type HeldMessage = {
  id: string; type: string; slug: string; listingName: string; toEmail: string | null;
  senderName: string; senderEmail: string; message: string; videoUrl: string | null;
  status: "pending" | "approved" | "rejected"; createdAt: string;
};

const row = (r: Record<string, unknown>): HeldMessage => ({
  id: String(r.id), type: String(r.type), slug: String(r.slug), listingName: String(r.listing_name || ""),
  toEmail: (r.to_email as string) || null, senderName: String(r.sender_name), senderEmail: String(r.sender_email),
  message: String(r.message), videoUrl: (r.video_url as string) || null,
  status: r.status as HeldMessage["status"], createdAt: new Date(r.created_at as string).toISOString(),
});

/** True once Neil has approved a message from this sender to this listing. */
export async function senderApproved(senderEmail: string, type: string, slug: string): Promise<boolean> {
  const r = await sql`SELECT 1 FROM mgp_held_messages WHERE lower(sender_email) = lower(${senderEmail}) AND type = ${type} AND slug = ${slug} AND status = 'approved' LIMIT 1`;
  return r.length > 0;
}

export async function holdMessage(m: Omit<HeldMessage, "id" | "status" | "createdAt">): Promise<void> {
  await sql`INSERT INTO mgp_held_messages (id, type, slug, listing_name, to_email, sender_name, sender_email, message, video_url)
    VALUES (${randomUUID()}, ${m.type}, ${m.slug}, ${m.listingName}, ${m.toEmail}, ${m.senderName}, ${m.senderEmail}, ${m.message}, ${m.videoUrl})`;
  const key = process.env.RESEND_API_KEY;
  if (key) {
    await new Resend(key).emails.send({
      from: "MyGuestPlayers <notifications@soccer-near-me.com>", to: [NOTIFY_EMAIL],
      subject: `Message to approve: ${m.listingName}`,
      html: `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0F3154;"><strong>${esc(m.senderName)}</strong> (${esc(m.senderEmail)}) wants to contact <strong>${esc(m.listingName)}</strong>.<br/><br/><a href="https://myguestplayers.com/guest-play/admin/messages" style="color:#DC373E;font-weight:bold;">Approve or reject it</a></p>`,
    }).catch((e) => console.error("Held message notice failed:", e));
  }
}

export async function listHeldMessages(status: "pending" | "all" = "pending"): Promise<HeldMessage[]> {
  const rows = status === "pending"
    ? await sql`SELECT * FROM mgp_held_messages WHERE status = 'pending' ORDER BY created_at ASC`
    : await sql`SELECT * FROM mgp_held_messages ORDER BY created_at DESC LIMIT 100`;
  return rows.map(row);
}

/** The inquiry email to the team or parent (same as a direct contact message). */
export async function sendInquiryEmail(m: { type: string; slug: string; listingName: string; toEmail: string | null; senderName: string; senderEmail: string; message: string; videoUrl: string | null; label: string; listingUrl: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const to = m.toEmail || NOTIFY_EMAIL;
  await sendWithDailyBcc(new Resend(key), "mgp-contact:inquiry", {
    from: "MyGuestPlayers <notifications@soccer-near-me.com>",
    to: [to], replyTo: m.senderEmail,
    subject: `New inquiry for ${m.listingName} (${m.label})`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px;">
        <h2 style="color: #1a365d;">New Contact Inquiry</h2>
        <p style="color: #666;">${m.type === "player" || m.type === "guestpost" ? "You are receiving this as the contact for this listing." : `Someone is interested in your listing on MyGuestPlayers.`}</p>
        <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
          <tr><td style="padding: 8px 0; color: #666; width: 120px;">Listing</td><td style="padding: 8px 0; font-weight: bold;">${esc(m.listingName)}</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">From</td><td style="padding: 8px 0; font-weight: bold;">${esc(m.senderName)}</td></tr>
          <tr><td style="padding: 8px 0; color: #666;">Email</td><td style="padding: 8px 0;"><a href="mailto:${esc(m.senderEmail)}">${esc(m.senderEmail)}</a></td></tr>
          ${m.videoUrl ? `<tr><td style="padding: 8px 0; color: #666;">Video</td><td style="padding: 8px 0;"><a href="${esc(m.videoUrl)}" style="color: #DC373E;">${esc(m.videoUrl)}</a></td></tr>` : ""}
        </table>
        <div style="background: #f7f7f7; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="color: #333; line-height: 1.6; margin: 0; white-space: pre-wrap;">${esc(m.message)}</p>
        </div>
        <a href="${m.listingUrl}" style="display: inline-block; padding: 12px 24px; background: #DC373E; color: white; text-decoration: none; border-radius: 8px; margin-top: 16px;">View Listing</a>
      </div>`,
  });
}

const PATHS: Record<string, string> = { guestpost: "guest-play/posts", guest: "guest-play", player: "players" };
const LABELS: Record<string, string> = { guestpost: "Guest Play Listing", guest: "Guest Play Listing", player: "Player Profile" };

/** Approve (send it) or reject (never sent). */
export async function decideHeldMessage(id: string, approve: boolean): Promise<boolean> {
  const rows = await sql`UPDATE mgp_held_messages SET status = ${approve ? "approved" : "rejected"}, decided_at = NOW() WHERE id = ${id} AND status = 'pending' RETURNING *`;
  if (!rows.length) return false;
  if (approve) {
    const m = row(rows[0]);
    await sendInquiryEmail({ ...m, label: LABELS[m.type] || m.type, listingUrl: `https://myguestplayers.com/${PATHS[m.type] || m.type}/${m.slug}` });
  }
  return true;
}
