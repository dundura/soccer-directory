import { Resend } from "resend";
import { enrollFollowups } from "@/lib/snm-mgp-followups";
import { e04Html, firstNameOf, heroGender } from "@/lib/e04-emails/render";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";
const FROM = "Soccer Near Me <notifications@soccer-near-me.com>";
const SITE = "https://www.soccer-near-me.com";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Only paths on this site, e.g. "/rankings/national/boys/u14".
const safePath = (p?: string) => (p && /^\/[A-Za-z0-9/_-]*$/.test(p) ? p : "");

// E04 design (Neil approved 2026-12-25): the shared SNM/MGP email look, "Your full rankings are unlocked." One hero per
// message: girls when they signed up from a girls rankings page, else boys. There is no email-settings page on Soccer
// Near Me yet, so "Manage email preferences" opens the account dashboard.
const WELCOME_SUBJECT = "Welcome to Soccer Near Me - your full rankings are unlocked";
export function welcomeHtml(first: string, backUrl: string, girls: boolean) {
  return e04Html("snm-welcome", {
    brand: "snm", g: girls ? "girls" : "boys", subject: WELCOME_SUBJECT,
    values: { first_name: first, rankings_url: backUrl, preferences_url: `${SITE}/dashboard` },
  });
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
  const first = firstNameOf(user.name); // empty: "Hi there,"
  const girls = heroGender(path) === "girls";

  await Promise.allSettled([
    // The welcome email is about the rankings, so it only goes to people who
    // signed up from a rankings page (Neil, 2026-11-30).
    fromRankings
      ? Promise.resolve().then(() => sendWithDailyBcc(resend, "snm-welcome", {
          from: FROM,
          to: [user.email],
          replyTo: NOTIFY_EMAIL,
          subject: WELCOME_SUBJECT,
          html: welcomeHtml(first, backUrl, girls),
        }))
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
  if (fromRankings) await enrollFollowups({ email: user.email, firstName: user.name, source: "snm-welcome", gender: girls ? "girls" : "boys" });
}
