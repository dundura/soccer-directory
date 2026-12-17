import { Resend } from "resend";

// MyGuestPlayers sign-ups (Neil 2026-12-17): Neil gets a heads-up for every new account, and the
// new user gets a MyGuestPlayers welcome email (BCC Neil). Never throws.
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";
const FROM = "MyGuestPlayers <notifications@soccer-near-me.com>";
const SITE = "https://myguestplayers.com";
// The welcome email goes to new users only once Neil has OK'd the sample (MGP_WELCOME_SEND=true).
const welcomeOn = () => process.env.MGP_WELCOME_SEND === "true";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const button = (href: string, text: string) => `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px;"><tr>
  <td bgcolor="#DC373E" style="background-color:#DC373E;border-radius:8px;">
    <a href="${href}" target="_blank" style="display:block;padding:13px 26px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;"><span style="color:#ffffff;">${text}</span></a>
  </td></tr></table>`;

export function mgpWelcomeHtml(first: string) {
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f5f9;margin:0;">
  <tr><td align="center" style="padding:28px 12px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;font-family:Arial,Helvetica,sans-serif;">
      <tr><td bgcolor="#0F3154" style="background:#0F3154;border-radius:16px 16px 0 0;padding:28px 36px;text-align:center;">
        <div style="color:#ffffff;font-size:26px;font-weight:800;line-height:1.25;">Welcome to MyGuestPlayers</div>
        <div style="color:#cbd5e1;font-size:15px;margin-top:8px;">Guest player spots for youth tournaments, showcases and trips.</div>
      </td></tr>
      <tr><td style="background:#ffffff;border-top:5px solid #DC373E;border-radius:0 0 16px 16px;padding:28px 36px 30px;font-size:16px;line-height:1.65;color:#334155;">
        <p style="margin:0 0 14px;">Hi ${esc(first)},</p>
        <p style="margin:0 0 18px;">Thanks for creating your free account. Here's what you can do:</p>
        <p style="margin:0 0 6px;"><strong style="color:#0F3154;">Player looking for guest play?</strong> Post your player so teams can find them.</p>
        ${button(`${SITE}/guest-play/posts/new?kind=player`, "Post your player")}
        <p style="margin:14px 0 6px;"><strong style="color:#0F3154;">Team that needs players?</strong> Post your event and get guest players.</p>
        ${button(`${SITE}/guest-play/posts/new?kind=team`, "Post your team event")}
        <p style="margin:18px 0 0;">You can see all your listings any time in <a href="${SITE}/dashboard" style="color:#DC373E;font-weight:bold;">My account</a>. Questions? Just reply to this email.</p>
        <p style="margin:18px 0 0;">The MyGuestPlayers Team</p>
      </td></tr>
    </table>
  </td></tr>
</table>`;
}

export async function sendMgpSignupEmails(user: { name: string; email: string }) {
  if (!resend) return;
  const first = (user.name || "").trim().split(/\s+/)[0] || "there";
  await Promise.allSettled([
    welcomeOn()
      ? resend.emails.send({ from: FROM, to: [user.email], bcc: [NOTIFY_EMAIL], replyTo: NOTIFY_EMAIL, subject: "Welcome to MyGuestPlayers", html: mgpWelcomeHtml(first) })
      : Promise.resolve(),
    resend.emails.send({
      from: FROM, to: [NOTIFY_EMAIL], replyTo: user.email,
      subject: `New MyGuestPlayers account: ${user.name}`,
      html: `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0F3154;"><strong>New MyGuestPlayers account</strong><br/>Name: ${esc(user.name)}<br/>Email: ${esc(user.email)}</p>`,
    }),
  ]).then((r) => r.forEach((x) => { if (x.status === "rejected") console.error("MGP signup email failed:", x.reason); }));
}
