import { Resend } from "resend";
import { enrollFollowups } from "@/lib/snm-mgp-followups";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";
const FROM = "Soccer Near Me <notifications@soccer-near-me.com>";
const SITE = "https://www.soccer-near-me.com";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Only paths on this site, e.g. "/rankings/national/boys/u14".
const safePath = (p?: string) => (p && /^\/[A-Za-z0-9/_-]*$/.test(p) ? p : "");

const HERO = "https://d2vm0l3c6tu9qp.cloudfront.net/email/snm-rankings/v1";

// Approved design (Neil, 2026-12-24): photo banner, "Find your team." card, navy button.
// One hero per message: girls when they signed up from a girls rankings page, else boys.
function welcomeHtml(first: string, backUrl: string, girls: boolean) {
  const url = esc(backUrl);
  const hero = esc(`${HERO}/${girls ? "girls" : "boys"}.jpg`);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Welcome to Soccer Near Me - your full rankings are unlocked</title></head>
<body style="margin:0;padding:0;background:#F5F7FA;font-family:Inter,Arial,Helvetica,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">Search every ranked boys’ and girls’ team from U13 to U19.</div>
<table role="presentation" width="100%" bgcolor="#F5F7FA" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 10px">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
<table role="presentation" width="100%" bgcolor="#ffffff" cellpadding="0" cellspacing="0" style="max-width:600px;border-radius:14px;text-align:left;table-layout:fixed">
<tr><td><a href="${url}"><img width="600" src="${hero}" alt="Rankings unlocked." style="border:0;width:100%;height:auto;display:block;border-radius:14px 14px 0 0;color:#0f3154;font:bold 25px Arial"></a></td></tr>
<tr><td style="padding:23px 6% 0;font:16px/24px Inter,Arial,sans-serif;color:#23364a;overflow-wrap:anywhere">Hi ${esc(first)},<br><br>Welcome to <strong>Soccer Near Me</strong>! Your free account now gives you access to the full national rankings.</td></tr>
<tr><td style="padding:18px 6% 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#F5F7FA" style="border-left:3px solid #DC373E;border-radius:6px"><tr><td style="padding:15px 17px;font:16px/23px Inter,Arial,sans-serif;color:#0F3154"><strong>Find your team.</strong><div style="padding-top:6px">Search every ranked boys’ and girls’ team from <strong>U13 to U19</strong>.</div></td></tr></table></td></tr>
<tr><td align="center" style="padding:22px 6%"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#0F3154" style="border-radius:30px;mso-padding-alt:15px 32px"><a href="${url}" style="font:bold 16px/20px Inter,Arial,sans-serif;padding:15px 32px;display:inline-block;color:#ffffff;text-decoration:none">See the full rankings</a></td></tr></table></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
<p style="margin:15px 0 2px;font:12px/18px Arial;color:#53667a">Soccer Near Me</p>
</td></tr></table></body></html>`;
}

/**
 * Emails sent when someone creates an account: a heads-up to Neil, plus a welcome to them (BCC Neil)
 * when they signed up from a rankings page.
 * Never throws: a failed email must not fail the sign-up.
 */
export async function sendSignupEmails(user: { name: string; email: string }, from?: string) {
  if (!resend) return;
  const path = safePath(from);
  const fromRankings = path.startsWith("/rankings");
  const backUrl = `${SITE}${fromRankings ? path : "/rankings"}`;
  const first = (user.name || "").trim().split(/\s+/)[0] || "there";

  await Promise.allSettled([
    // The welcome email is about the rankings, so it only goes to people who
    // signed up from a rankings page (Neil, 2026-11-30).
    fromRankings
      ? resend.emails.send({
          from: FROM,
          to: [user.email],
          bcc: [NOTIFY_EMAIL],
          replyTo: NOTIFY_EMAIL,
          subject: "Welcome to Soccer Near Me - your full rankings are unlocked",
          html: welcomeHtml(first, backUrl, path.startsWith("/rankings/national/girls")),
        })
      : Promise.resolve(),
    resend.emails.send({
      from: FROM,
      to: [NOTIFY_EMAIL],
      replyTo: user.email,
      subject: `New Soccer Near Me account: ${user.name}`,
      html: `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#0F3154;">
        <strong>New account created</strong><br/>
        Name: ${esc(user.name)}<br/>
        Email: ${esc(user.email)}<br/>
        Signed up from: ${path ? `<a href="${SITE}${path}">${SITE}${path}</a>` : "the dashboard"}
      </p>`,
    }),
  ]).then((r) => r.forEach((x) => { if (x.status === "rejected") console.error("Signup email failed:", x.reason); }));
  // Parents who got the "rankings unlocked" welcome get the 5 follow-ups, then Evergreen (E04, Neil 2026-12-25).
  if (fromRankings) await enrollFollowups({ email: user.email, firstName: user.name, source: "snm-welcome" });
}
