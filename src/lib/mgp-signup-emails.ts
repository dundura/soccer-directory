import { Resend } from "resend";

// MyGuestPlayers sign-ups (Neil 2026-12-17): Neil gets a heads-up for every new account, and the
// new user gets a MyGuestPlayers welcome email (BCC Neil). Never throws.
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";
const FROM = "MyGuestPlayers <notifications@soccer-near-me.com>";
const SITE = "https://myguestplayers.com";
// Welcome email approved by Neil 2026-12-17: on (MGP_WELCOME_SEND=false turns it off).
const welcomeOn = () => process.env.MGP_WELCOME_SEND !== "false";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Coach onboarding look (Neil 2026-12-17): blue gradient header with an orange rule, white rounded card,
// orange-edged callouts with pill buttons, light footer.
const pill = (href: string, text: string) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 0;"><tr><td bgcolor="#F97316" style="background:#F97316;border-radius:28px;"><a href="${href}" target="_blank" style="display:inline-block;padding:12px 30px;color:#ffffff;font-size:15px;font-weight:800;text-decoration:none;border-radius:28px;">${text}</a></td></tr></table>`;

const callout = (title: string, text: string, href: string, label: string) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#FFF7ED;border-left:5px solid #F97316;border-radius:8px;margin:0 0 16px;"><tr><td style="padding:16px 20px;font-size:16px;line-height:1.55;color:#0F3154;"><strong>${title}</strong>${text ? `<br/>${text}` : ""}${pill(href, label)}</td></tr></table>`;

export function mgpWelcomeHtml(first: string) {
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f4f8;margin:0;">
  <tr><td style="padding:32px 16px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" align="center" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);font-family:Arial,Helvetica,sans-serif;">
      <tr><td bgcolor="#1e3a8a" style="background-color:#1e3a8a;background-image:linear-gradient(135deg,#1e3a8a 0%,#2563eb 100%);padding:32px 40px;border-bottom:5px solid #F97316;">
        <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#bfdbfe;letter-spacing:2px;text-transform:uppercase;">MyGuestPlayers</p>
        <h1 style="margin:0;font-size:26px;font-weight:800;color:#ffffff;line-height:1.25;">Welcome, ${esc(first)}!</h1>
      </td></tr>
      <tr><td style="padding:36px 40px 32px;font-size:16px;line-height:1.7;color:#374151;">
        <p style="margin:0 0 20px;">Thanks for creating your free account. MyGuestPlayers connects teams that need players with players looking for guest spots at tournaments, showcases and trips.</p>
        ${callout("Player looking for guest play?", "", `${SITE}/guest-play/posts/new?kind=player`, "Post your player")}
        ${callout("Team that needs players?", "", `${SITE}/guest-play/posts/new?kind=team`, "Post your team event")}
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#F5F8FB;border-left:5px solid #2563eb;border-radius:8px;margin:0;"><tr><td style="padding:16px 20px;font-size:16px;line-height:1.55;color:#0F3154;">See all your listings any time in My account. Questions? Just reply to this email.<br/><a href="${SITE}" style="color:#2563eb;font-weight:bold;">myguestplayers.com</a></td></tr></table>
        <p style="margin:22px 0 0;">The MyGuestPlayers Team</p>
      </td></tr>
      <tr><td style="background-color:#f8fafc;padding:18px 40px;text-align:center;border-top:1px solid #e2e8f0;">
        <p style="margin:0;font-size:12px;color:#94a3b8;">&copy; ${new Date().getFullYear()} MyGuestPlayers</p>
      </td></tr>
    </table>
  </td></tr>
</table>`;
}

// Email #2 (Neil 2026-12-17): a note from Neil asking them to share their listing in the Facebook group.
export const MGP_GROUP_URL = "https://www.facebook.com/groups/guestplayers";
export function mgpShareListingHtml(first: string, listingUrl: string) {
  const btn = (href: string, text: string, bg: string) => `<td bgcolor="${bg}" style="background:${bg};border-radius:28px;"><a href="${href}" target="_blank" style="display:inline-block;padding:12px 26px;color:#ffffff;font-size:15px;font-weight:800;text-decoration:none;border-radius:28px;">${text}</a></td>`;
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f4f8;margin:0;">
  <tr><td style="padding:32px 16px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" align="center" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);font-family:Arial,Helvetica,sans-serif;">
      <tr><td bgcolor="#1e3a8a" style="background-color:#1e3a8a;background-image:linear-gradient(135deg,#1e3a8a 0%,#2563eb 100%);padding:32px 40px;border-bottom:5px solid #F97316;">
        <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#bfdbfe;letter-spacing:2px;text-transform:uppercase;">MyGuestPlayers</p>
        <h1 style="margin:0;font-size:26px;font-weight:800;color:#ffffff;line-height:1.25;">Thanks for your listing, ${esc(first)}!</h1>
      </td></tr>
      <tr><td style="padding:36px 40px 32px;font-size:16px;line-height:1.7;color:#374151;">
        <p style="margin:0 0 14px;">Now that your listing is live, add your photos and any videos. It looks better, and it helps your listing show up in Google searches.</p>
        <p style="margin:0 0 14px;padding:14px 18px;background:#EAF1F8;border-left:4px solid #F97316;border-radius:0 10px 10px 0;font-weight:700;color:#1e3a8a;">We share a select few listings in our guest player group on Facebook, working our way down the list.</p>
        <p style="margin:0 0 18px;">You can also share your listing in the group yourself anytime, once your photos are added.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${btn(`${listingUrl}/edit`, "Add photos and videos", "#F97316")}<td style="width:10px;"></td>${btn(MGP_GROUP_URL, "Go to the group", "#2563eb")}</tr></table>
      </td></tr>
      <tr><td style="background-color:#f8fafc;padding:18px 40px;text-align:center;border-top:1px solid #e2e8f0;">
        <p style="margin:0;font-size:12px;color:#94a3b8;">&copy; ${new Date().getFullYear()} MyGuestPlayers</p>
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

/** After a tryout is created on Soccer Near Me: it is shared on myguestplayers.com/tryouts too (approved by Neil 2026-12-17). */
export function tryoutOnMgpHtml(first: string, tryoutName: string) {
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f0f4f8;margin:0;">
  <tr><td style="padding:32px 16px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" align="center" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);font-family:Arial,Helvetica,sans-serif;">
      <tr><td bgcolor="#1e3a8a" style="background-color:#1e3a8a;background-image:linear-gradient(135deg,#1e3a8a 0%,#2563eb 100%);padding:32px 40px;border-bottom:5px solid #F97316;">
        <p style="margin:0 0 6px;font-size:12px;font-weight:700;color:#bfdbfe;letter-spacing:2px;text-transform:uppercase;">MyGuestPlayers</p>
        <h1 style="margin:0;font-size:26px;font-weight:800;color:#ffffff;line-height:1.25;">Your tryout is on MyGuestPlayers too!</h1>
      </td></tr>
      <tr><td style="padding:36px 40px 32px;font-size:16px;line-height:1.7;color:#374151;">
        <p style="margin:0 0 14px;">Hi ${esc(first)},</p>
        <p style="margin:0 0 18px;">Your tryout <b>${esc(tryoutName)}</b> is live on Soccer Near Me. It's also shared on MyGuestPlayers, our guest player site, where soccer families look for teams.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#F97316" style="background:#F97316;border-radius:28px;"><a href="https://myguestplayers.com/tryouts" target="_blank" style="display:inline-block;padding:12px 26px;color:#ffffff;font-size:15px;font-weight:800;text-decoration:none;border-radius:28px;">See it on MyGuestPlayers</a></td></tr></table>
      </td></tr>
      <tr><td style="background-color:#f8fafc;padding:18px 40px;text-align:center;border-top:1px solid #e2e8f0;">
        <p style="margin:0;font-size:12px;color:#94a3b8;">&copy; ${new Date().getFullYear()} MyGuestPlayers</p>
      </td></tr>
    </table>
  </td></tr>
</table>`;
}

export async function sendTryoutOnMgpEmail(user: { name?: string | null; email?: string | null }, tryoutName: string) {
  if (!resend || !user.email) return;
  const first = (user.name || "").trim().split(/\s+/)[0] || "there";
  try {
    await resend.emails.send({ from: FROM, to: [user.email], bcc: [NOTIFY_EMAIL], replyTo: NOTIFY_EMAIL, subject: "Your tryout is on MyGuestPlayers too", html: tryoutOnMgpHtml(first, tryoutName) });
  } catch (e) { console.error("tryout MGP email failed", e); }
}
