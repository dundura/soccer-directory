import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";
const FROM = "Soccer Near Me <notifications@soccer-near-me.com>";
const SITE = "https://www.soccer-near-me.com";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Only paths on this site, e.g. "/rankings/national/boys/u14".
const safePath = (p?: string) => (p && /^\/[A-Za-z0-9/_-]*$/.test(p) ? p : "");

function welcomeHtml(first: string, backUrl: string, fromRankings: boolean) {
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f5f9;margin:0;">
  <tr>
    <td align="center" style="padding:28px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" align="center" style="max-width:600px;width:100%;font-family:Arial,Helvetica,sans-serif;">
        <tr>
          <td bgcolor="#1e3a8a" style="background:#1e3a8a;background-color:#1e3a8a;background-image:linear-gradient(135deg,#1e3a8a,#2563eb);border-radius:16px 16px 0 0;padding:30px 36px;text-align:center;">
            <div style="color:#bfdbfe;font-size:11px;font-weight:bold;letter-spacing:3px;margin-bottom:10px;">SOCCER NEAR ME</div>
            <div style="color:#ffffff;font-size:26px;font-weight:800;line-height:1.25;">Welcome to Soccer Near Me</div>
          </td>
        </tr>
        <tr>
          <td style="background:#ffffff;border-top:5px solid #DC373E;padding:30px 36px 8px;font-size:16px;line-height:1.65;color:#334155;">
            <p style="margin:0 0 14px;">Hi ${esc(first)},</p>
            <p style="margin:0 0 22px;">Thanks for creating your free account. ${fromRankings ? "The full national rankings are now unlocked for you: every ranked team, U13 to U19, boys and girls, with search." : "You now have full access to the national youth soccer rankings: every ranked team, U13 to U19, boys and girls, with search."}</p>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 26px;">
              <tr>
                <td align="center" bgcolor="#DC373E" style="background-color:#DC373E;border-radius:28px;">
                  <a href="${backUrl}" target="_blank" style="display:block;padding:15px 38px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:28px;"><span style="color:#ffffff;">See the full rankings</span></a>
                </td>
              </tr>
            </table>
            <p style="margin:0 0 22px;">You can also use Soccer Near Me to find clubs, camps, tryouts, trainers and tournaments near you.</p>
          </td>
        </tr>
        <tr>
          <td style="background:#ffffff;border-radius:0 0 16px 16px;padding:8px 36px 32px;font-size:16px;line-height:1.65;color:#334155;">
            <p style="margin:0 0 18px;">If you have any questions, just reply to this email.</p>
            <p style="margin:0;">The Soccer Near Me Team</p>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`;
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
          html: welcomeHtml(first, backUrl, fromRankings),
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
}
