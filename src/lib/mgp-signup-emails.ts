import { Resend } from "resend";
import { enrollFollowups } from "@/lib/snm-mgp-followups";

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

// Welcome email v2 (Neil's kit, 2026-12-23: Downloads\To Do\125. MyGuestPlayers welcome email).
// The "Find your next game." headline is part of the hero artwork. Links are fixed production URLs.
export const MGP_WELCOME_LINKS = {
  hero: `${SITE}/myguestplayers-assets/email/welcome-hero-v1.jpg`,
  player: `${SITE}/guest-play/posts/new?kind=player`,
  team: `${SITE}/guest-play/posts/new?kind=team`,
  account: `${SITE}/dashboard`,
  // There is no account-wide email settings / unsubscribe page yet; the account page is the closest.
  preferences: `${SITE}/dashboard`,
};

/** `first` may be empty: the heading is then just "Welcome!". `year` is filled at send time. */
export function mgpWelcomeHtml(first: string, year = new Date().getFullYear()) {
  const L = MGP_WELCOME_LINKS;
  const name = (first || "").trim();
  const heading = name ? `Welcome, ${esc(name)}!` : "Welcome!";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Welcome to MyGuestPlayers</title><style>@media only screen and (max-width:520px){.choice{display:block!important;width:100%!important;padding:0 0 12px!important}.pad{padding:22px 18px 10px!important}.card{padding:16px!important}.title{font-size:24px!important}.question{margin-bottom:12px!important}.foot{padding:15px 18px!important}}</style></head>
<body style="margin:0;background:#f2f6fa;font-family:Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">Your free account is ready. Find a guest spot or recruit a player for your team.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f6fa"><tr><td align="center" style="padding:16px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fff;border-radius:15px;overflow:hidden;color:#0f3154;font:16px/1.5 Arial,sans-serif">
<tr><td><img src="${L.hero}" alt="MyGuestPlayers — Find your next game." width="600" style="display:block;width:100%;height:auto;color:white;background:#0f3154"></td></tr>
<tr><td class="pad" style="padding:26px 28px 24px">
<h1 class="title" style="font:bold 28px/1.2 Arial,sans-serif;margin:0 0 10px;color:#0f3154;overflow-wrap:anywhere">${heading}</h1>
<p style="margin:0 0 20px;color:#42566b">Your free account is ready. Find a guest spot or recruit players for your next event.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td class="choice" valign="top" width="50%" style="padding-right:6px"><table role="presentation" cellpadding="0" cellspacing="0" width="100%" bgcolor="#EFF6FD" style="border-radius:12px"><tr><td class="card" style="padding:18px 15px"><div style="font:bold 12px/1.4 Arial;letter-spacing:1.4px;text-transform:uppercase;color:#50627a">For players</div>
<div class="question" style="font:bold 17px/1.3 Arial;color:#0f3154;margin:5px 0 17px">Looking for a guest spot?</div>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" bgcolor="#DC373E" style="border-radius:8px"><a href="${L.player}" style="display:block;color:white;text-decoration:none;font:bold 16px/1.2 Arial;padding:14px 5px">Post your player</a></td></tr></table></td></tr></table></td><td class="choice" valign="top" width="50%" style="padding-left:6px"><table role="presentation" cellpadding="0" cellspacing="0" width="100%" bgcolor="#FFF2EF" style="border-radius:12px"><tr><td class="card" style="padding:18px 15px"><div style="font:bold 12px/1.4 Arial;letter-spacing:1.4px;text-transform:uppercase;color:#50627a">For teams</div>
<div class="question" style="font:bold 17px/1.3 Arial;color:#0f3154;margin:5px 0 17px">Need guest players?</div>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center" bgcolor="#DC373E" style="border-radius:8px"><a href="${L.team}" style="display:block;color:white;text-decoration:none;font:bold 16px/1.2 Arial;padding:14px 5px">Post your team event</a></td></tr></table></td></tr></table></td></tr></table></td></tr>
<tr><td class="foot" style="padding:20px 28px;border-top:1px solid #e4ebf3;text-align:center;color:#44586d;font:15px/1.6 Arial">Manage your listings in <a style="color:#0f3154;font-weight:bold" href="${L.account}">My account</a>.<br>Questions? Just reply to this email.</td></tr>
<tr><td align="center" style="padding:13px;background:#0f3154;font:14px/1.5 Arial;color:#fff"><a style="color:#fff;text-decoration:none" href="${SITE}"><b>MyGuestPlayers.com</b></a></td></tr></table>
<div style="padding:14px 0;color:#53657b;font:12px Arial">&copy; ${year} MyGuestPlayers &nbsp; · &nbsp; <a href="${L.preferences}" style="color:#53657b">Email preferences</a></div>
</td></tr></table></body></html>`;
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
  const first = (user.name || "").trim().split(/\s+/)[0] || ""; // empty: the welcome says just "Welcome!"
  await Promise.allSettled([
    welcomeOn()
      ? resend.emails.send({ from: FROM, to: [user.email], bcc: [NOTIFY_EMAIL], replyTo: NOTIFY_EMAIL, subject: "Welcome to MyGuestPlayers", html: mgpWelcomeHtml(first, new Date().getFullYear()) })
      : Promise.resolve(),
    resend.emails.send({
      from: FROM, to: [NOTIFY_EMAIL], replyTo: user.email,
      subject: `New MyGuestPlayers account: ${user.name}`,
      html: `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0F3154;"><strong>New MyGuestPlayers account</strong><br/>Name: ${esc(user.name)}<br/>Email: ${esc(user.email)}</p>`,
    }),
  ]).then((r) => r.forEach((x) => { if (x.status === "rejected") console.error("MGP signup email failed:", x.reason); }));
  // Welcome email sent: 5 follow-ups, then Evergreen (E04, Neil 2026-12-25).
  if (welcomeOn()) await enrollFollowups({ email: user.email, firstName: user.name, source: "mgp-welcome" });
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

/** tryoutSlug: the new tryout, so the club follow-ups can link to its edit page. */
export async function sendTryoutOnMgpEmail(user: { name?: string | null; email?: string | null }, tryoutName: string, tryoutSlug?: string) {
  if (!resend || !user.email) return;
  const first = (user.name || "").trim().split(/\s+/)[0] || "there";
  try {
    await resend.emails.send({ from: FROM, to: [user.email], bcc: [NOTIFY_EMAIL], replyTo: NOTIFY_EMAIL, subject: "Your tryout is on MyGuestPlayers too", html: tryoutOnMgpHtml(first, tryoutName) });
    // Club/coach follow-ups: day 3, 7, 14 (E04, Neil 2026-12-25).
    await enrollFollowups({ email: user.email, firstName: user.name, source: "mgp-tryout", listing: { type: "tryout", slug: tryoutSlug } });
  } catch (e) { console.error("tryout MGP email failed", e); }
}
