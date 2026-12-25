// "Find my best fit" emails (Neil 2026-12-24): a short confirm email (double opt-in), then the list
// of 10. Same look as the MyGuestPlayers welcome email: white card, navy text, red buttons, navy foot.

import { e04Html, type E04Template, type HeroGender } from "@/lib/e04-emails/render";

export const BF_SITE = "https://myguestplayers.com";
const LOGO = `${BF_SITE}/myguestplayers-assets/brand/homepage-ring-logo-header.png`;
const WORDMARK = `${BF_SITE}/myguestplayers-assets/brand/wordmark-exact.png`;
export const BF_LINKS = {
  browse: `${BF_SITE}/browse`,
  coachNote: `${BF_SITE}/coach-note`,
  collegeCoachEmail: `${BF_SITE}/college-coach-email`,
  sevenDay: "https://www.anytime-soccer.com/free-soccer-drills-for-kids",
  player: `${BF_SITE}/guest-play/posts/new?kind=player`,
  team: `${BF_SITE}/guest-play/posts/new?kind=team`,
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

// Soccer Near Me header for the SNM/MGP follow-up series (snm-mgp-followups.ts): pin icon + name (no PNG wordmark exists).
const SNM_SITE = "https://www.soccer-near-me.com";
const SNM_HEADER = `<a href="${SNM_SITE}" style="text-decoration:none"><img src="${SNM_SITE}/snm-icon-512.png" alt="" width="44" height="44" style="display:inline-block;width:44px;height:44px;border:0;vertical-align:middle"><span style="display:inline-block;vertical-align:middle;margin-left:10px;font:bold 24px/1 Arial,sans-serif;color:#0f3154">Soccer Near Me</span></a>`;

function frame(title: string, preheader: string, body: string, footNote: string, navyFoot = true, heroSrc?: string, brand: "mgp" | "snm" = "mgp") {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>@media only screen and (max-width:520px){.pad{padding:22px 18px 12px!important}.title{font-size:24px!important}.crest{width:40px!important;height:40px!important}}</style></head>
<body style="margin:0;background:#f2f6fa;font-family:Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f6fa"><tr><td align="center" style="padding:16px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fff;border-radius:15px;overflow:hidden;color:#0f3154;font:16px/1.5 Arial,sans-serif">
${heroSrc ? `<tr><td><img src="${esc(heroSrc)}" width="600" alt="${esc(title)}" style="display:block;width:100%;height:auto;border:0"></td></tr>` : `<tr><td align="center" style="padding:20px 20px 16px;border-bottom:4px solid #DC373E">${brand === "snm" ? SNM_HEADER : `<a href="${BF_SITE}"><img src="${LOGO}" alt="MyGuestPlayers" width="200" style="display:block;width:200px;height:auto;border:0"></a>`}</td></tr>`}
<tr><td class="pad" style="padding:26px 28px 22px">${body}</td></tr>
${navyFoot ? `<tr><td align="center" style="padding:13px;background:#0f3154;font:14px/1.5 Arial;color:#fff"><a style="color:#fff;text-decoration:none" href="${BF_SITE}"><b>MyGuestPlayers.com</b></a></td></tr>` : ""}</table>
<div style="padding:14px 10px;color:#53657b;font:12px/1.6 Arial;max-width:560px">${footNote}</div>
</td></tr></table></body></html>`;
}

const button = (href: string, text: string, bg = "#DC373E") =>
  `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:6px 0 4px"><tr><td align="center" bgcolor="${bg}" style="border-radius:10px"><a href="${href}" style="display:block;color:#fff;text-decoration:none;font:bold 18px/1.2 Arial;padding:16px 10px">${text}</a></td></tr></table>`;

/** Email 1: confirm your email. */
export function confirmEmailHtml(opts: { first: string; guideName: string; confirmUrl: string }) {
  const hi = opts.first ? `Hi ${esc(opts.first)},` : "Hi,";
  const body = `<h1 class="title" style="font:bold 28px/1.2 Arial,sans-serif;margin:0 0 12px;color:#0f3154">Confirm your email</h1>
<p style="margin:0 0 8px;color:#42566b">${hi}</p>
<p style="margin:0 0 20px;color:#42566b">Tap the button to confirm it's you, and we'll send your list of the 10 best-fit ${esc(opts.guideName)} for your player.</p>
${button(opts.confirmUrl, "Confirm &amp; get my list")}
<p style="margin:16px 0 0;color:#6a7c90;font-size:13px">The link works for 7 days. Didn't ask for this? Ignore this email and we won't send anything.</p>`;
  return frame("Confirm your email", "One tap and your list of 10 is on its way.", body, "You're getting this because someone used the Find my best fit tool on MyGuestPlayers with this email.");
}

/** Reminder: sent once, about a day after the confirm email, if they never confirmed (Neil 2026-12-25). */
export function confirmReminderHtml(opts: { first: string; guideName: string; confirmUrl: string }) {
  const hi = opts.first ? `Hi ${esc(opts.first)},` : "Hi,";
  const body = `<h1 class="title" style="font:bold 28px/1.2 Arial,sans-serif;margin:0 0 12px;color:#0f3154">Your list is waiting.</h1>
<p style="margin:0 0 8px;color:#42566b">${hi}</p>
<p style="margin:0 0 20px;color:#42566b">Your list of the 10 best-fit ${esc(opts.guideName)} for your player is ready. Tap the button to confirm your email, and we'll send it right away.</p>
<p style="margin:0 0 20px;color:#6a7c90;font-size:13px">This is the only reminder. Didn't ask for this? Ignore this email and we won't send anything.</p>
${button(opts.confirmUrl, "Confirm &amp; get my list")}`;
  return frame("Your list is waiting.", "One tap and your list of 10 is on its way.", body, "You're getting this because someone used the Find my best fit tool on MyGuestPlayers with this email.");
}

/** Email 2: the list is ready (sent after the confirm click). ChatGPT design (Neil 2026-12-24, To Do 211):
 *  boys/girls "Your best fit" hero, "{first}, your 10 best-fit clubs are ready", the answers box, the red
 *  "See my matches" pill to the saved list (/best-fit/list), "Change your answers", footer + unsubscribe.
 *  Neil's rules over the design: no clubs in the email (the PDF of the list is attached), no guest-play
 *  buttons (guest play is a later email). heroSrc overrides the hosted hero (samples sent before deploy). */
export function listEmailHtml(opts: {
  first: string; noun: string; count: number; answersLine: string; listUrl: string; changeUrl: string; unsubscribeUrl: string;
  g: "boys" | "girls"; pdfAttached?: boolean; heroSrc?: string;
}) {
  const noun = opts.count === 1 ? opts.noun.replace(/ies$/, "y").replace(/s$/, "") : opts.noun;
  const title = `${opts.first ? `${esc(opts.first)}, your` : "Your"} ${opts.count} best-fit ${esc(noun)} ${opts.count === 1 ? "is" : "are"} ready`;
  const hero = opts.heroSrc ?? `${BF_SITE}/best-fit/email-hero-${opts.g}.jpg`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your best-fit ${esc(opts.noun)}</title><style>@media only screen and (max-width:520px){.copy{padding:22px 20px!important}.subject{font-size:26px!important}}</style></head>
<body style="margin:0;padding:0;background:#f3f6fa">
<div style="display:none;max-height:0;overflow:hidden">Your ${opts.count} matches are ready. One tap to see them.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f6fa"><tr><td align="center" style="padding:20px 0">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;color:#0f3154;font:16px/1.5 Arial,sans-serif">
<tr><td><a href="${esc(opts.listUrl)}"><img src="${esc(hero)}" width="600" alt="Your best fit" style="display:block;width:100%;height:auto;border:0"></a></td></tr>
<tr><td class="copy" align="center" style="padding:26px 36px;text-align:center">
<h1 class="subject" style="font:bold 30px/1.16 Arial,sans-serif;letter-spacing:-1px;margin:0 0 18px;color:#0f3154">${title}</h1>
<div style="background:#eff6fd;border-left:3px solid #dc373e;padding:12px 14px;font-size:14px;text-align:left;color:#0f3154">${esc(opts.answersLine)}</div>
${opts.pdfAttached ? `<p style="margin:18px 0 0;color:#0f3154">Your list is attached as a PDF too.</p>` : ""}
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:345px;margin:18px auto 0"><tr><td align="center" bgcolor="#dc373e" style="border-radius:40px"><a href="${esc(opts.listUrl)}" style="display:block;color:#ffffff;text-decoration:none;font:bold 18px/1.2 Arial,sans-serif;padding:15px 8px;border-radius:40px">See my matches</a></td></tr></table>
<div style="font-size:13px;color:#536678;margin:22px 0 0">Want different results? <a style="color:#0f3154" href="${esc(opts.changeUrl)}">Change your answers.</a></div>
</td></tr>
<tr><td align="center" style="border-top:1px solid #e1e9f0;text-align:center;padding:20px;color:#516478;font:12px/1.6 Arial,sans-serif"><a href="${BF_SITE}"><img src="${WORDMARK}" width="142" alt="MyGuestPlayers" style="display:inline-block;width:142px;height:auto;border:0"></a><br>You asked for this list on MyGuestPlayers. We’ll also send occasional guest-player tips.<br><a style="color:#516478" href="${esc(opts.unsubscribeUrl)}">Unsubscribe</a></td></tr>
</table></td></tr></table></body></html>`;
}

/** Follow-up emails after the list (Neil approved 2026-12-25, copy word for word). Sent by the
 *  best-fit-followups cron on day 2, 5, 9, 14 and 21 after the list. Each guide group has its own
 *  copy for emails 1-4; email 5 (from Neil) is shared. Groups are switched on in followups.ts
 *  (FOLLOWUP_GROUP_ENABLED) once their copy is approved.
 *  Neil's rule: each email ends with the button, then only the unsubscribe link. So the navy
 *  footer bar of frame() is left off here. */
export type FollowupGroup = "clubs" | "tournaments" | "college";
export type FollowupCopy = { subject: string; heading: string; paras: string[]; button?: { text: string; href: string }; fromName?: string };
/** template: the E04 design for this email (Neil approved 2026-12-25); the copy above stays for reference and subjects. */
export type Followup = FollowupCopy & { step: number; day: number; template?: E04Template };

/** E04 templates per group: A = clubs (and the SNM/MGP sign-up parents), B = college, C = tournaments. */
const GROUP_TEMPLATE_PREFIX: Record<FollowupGroup, string> = { clubs: "parent-followup", college: "college-parent-followup", tournaments: "tournament-parent-followup" };

/** Stands in for the person's own saved-list link; followups.ts swaps it before sending. */
export const LIST_URL = "__LIST_URL__";

/** Guide key -> copy group (Neil 2026-12-25). Anything not listed is "clubs". */
export const GUIDE_GROUP: Record<string, FollowupGroup> = {
  tournaments: "tournaments",
  college: "college", hbcu: "college", collegeclub: "college",
};
export const groupOf = (guide: string): FollowupGroup => GUIDE_GROUP[guide] ?? "clubs";

/** Day after the list each step goes out. */
export const FOLLOWUP_DAYS: Record<number, number> = { 1: 2, 2: 5, 3: 9, 4: 14, 5: 21 };

/** Emails 1-4 per group. All three groups approved 2026-12-25. */
export const FOLLOWUP_COPY: Record<FollowupGroup, Partial<Record<1 | 2 | 3 | 4, FollowupCopy>>> = {
  clubs: {
    1: {
      subject: "Get seen by the clubs on your list", heading: "Guest play gets your player seen.",
      paras: ["Clubs pick players they have seen play. A guest spot at a tournament puts your player in front of new coaches.", "Teams post guest spots on MyGuestPlayers every week. Find one near you."],
      button: { text: "Find guest spots", href: BF_LINKS.browse },
    },
    2: {
      subject: "What to say to a coach", heading: "A short note opens the door.",
      paras: ["Coaches get a lot of emails. Keep yours short. Say who your player is, their position and their birth year, and ask when they can come watch.", "We wrote a simple note you can copy."],
      button: { text: "Get the coach note", href: BF_LINKS.coachNote },
    },
    3: {
      subject: "Be ready when the coach is watching", heading: "Get better between tryouts.",
      paras: ["When a coach comes to watch, first touch and confidence on the ball stand out. A little practice at home each day makes a big difference.", "Start with our free 7-Day Training Plan. All you need is a ball and a wall."],
      button: { text: "Get the free 7-Day Plan", href: BF_LINKS.sevenDay },
    },
    4: {
      subject: "Let teams find your player", heading: "Post your player.",
      paras: ["Teams that need a guest player look on MyGuestPlayers first. Post your player's age, position and area, and teams can reach out to you."],
      button: { text: "Post my player", href: BF_LINKS.player },
    },
  },
  // Tournament lists (Neil approved 2026-12-25). "See my list" is filled in per person (LIST_URL).
  tournaments: {
    1: {
      subject: "Good tournaments fill up fast", heading: "Apply early.",
      paras: ["The best tournaments fill up months ahead. Pick two or three from your list and apply this week."],
      button: { text: "See my list", href: LIST_URL },
    },
    2: {
      subject: "Short a player for the tournament?", heading: "Fill your roster.",
      paras: ["Injuries and family trips happen. If your team is short a player, post a guest spot on MyGuestPlayers. Players near the tournament can reach out to you."],
      button: { text: "Post a guest spot", href: BF_LINKS.team },
    },
    3: {
      subject: "Be ready for game day", heading: "Get sharp before the tournament.",
      paras: ["Tournaments mean lots of games in a short time. A good first touch helps players stay sharp when their legs get tired.", "Start with our free 7-Day Training Plan. All you need is a ball and a wall."],
      button: { text: "Get the free 7-Day Plan", href: BF_LINKS.sevenDay },
    },
    4: {
      subject: "Want more games this season?", heading: "Play as a guest.",
      paras: ["Teams look for guest players for tournaments all year. Post your player's age, position and area, and teams can reach out to you."],
      button: { text: "Post my player", href: BF_LINKS.player },
    },
  },
  // College, HBCU and college club lists (Neil approved 2026-12-25).
  college: {
    1: {
      subject: "Get seen by college coaches", heading: "Play where coaches are watching.",
      paras: ["College coaches find players at showcase tournaments. A guest spot on a showcase team puts your player in front of them.", "Teams post guest spots on MyGuestPlayers every week. Find one near you."],
      button: { text: "Find guest spots", href: BF_LINKS.browse },
    },
    2: {
      subject: "What to say to a college coach", heading: "A short email opens the door.",
      paras: ["College coaches get hundreds of emails. Keep yours short. Share your player's grad year, position, GPA and a short highlight video, and tell them where they can watch your player next.", "We wrote a simple email you can copy."],
      button: { text: "Get the coach email", href: BF_LINKS.collegeCoachEmail },
    },
    3: {
      subject: "Be ready when the coach is watching", heading: "Get better before showcase season.",
      paras: ["College coaches notice first touch and confidence on the ball. A little practice at home each day makes a big difference.", "Start with our free 7-Day Training Plan. All you need is a ball and a wall."],
      button: { text: "Get the free 7-Day Plan", href: BF_LINKS.sevenDay },
    },
    4: {
      subject: "Let teams find your player", heading: "Post your player.",
      paras: ["Showcase teams that need a guest player look on MyGuestPlayers first. Post your player's grad year, position and area, and teams can reach out to you."],
      button: { text: "Post my player", href: BF_LINKS.player },
    },
  },
};

/** Email 5, shared by every group. Approved by Neil 2026-12-25. From Neil Crawford. No button. */
export const FOLLOWUP_5: FollowupCopy = {
  subject: "A note from Neil", heading: "We're going through this too.", fromName: "Neil Crawford",
  paras: ["I'm Neil, founder of Anytime Soccer Training. My son is going through a similar process right now.", "Over the next few weeks, I'll send you the tips that helped our family with training and research."],
};

/** The email for this group and step, or null if it has no copy. */
export function followupFor(group: FollowupGroup, step: number): Followup | null {
  const copy = step === 5 ? FOLLOWUP_5 : FOLLOWUP_COPY[group][step as 1 | 2 | 3 | 4];
  return copy && FOLLOWUP_DAYS[step] ? { ...copy, step, day: FOLLOWUP_DAYS[step], template: `${GROUP_TEMPLATE_PREFIX[group]}-${step}` as E04Template } : null;
}

/** Header image slot per email (ChatGPT makes them). Only used once the file is live; see followups.ts. */
export const followupHeroUrl = (step: number) => `${BF_SITE}/images/email/best-fit/followup-${step}.jpg`;

/** The follow-up email. With f.template (every live follow-up) it is the E04 design: brand picks the logo and site
 *  name, g the -boys/-girls hero, "Manage email preferences" is the recipient's unsubscribe link, listUrl fills the
 *  tournament "See my list" button and listingEditUrl the club "Update my listing" button. subject overrides f.subject
 *  (page title). Without a template: the older frame (heroSrc: a 600px header image in place of the logo bar). */
export function followupEmailHtml(f: Followup, opts: {
  first: string; unsubscribeUrl: string; heroSrc?: string; brand?: "mgp" | "snm"; g?: HeroGender; listUrl?: string; listingEditUrl?: string; subject?: string;
}) {
  if (f.template) {
    return e04Html(f.template, {
      brand: opts.brand ?? "mgp", g: opts.g ?? "boys", subject: opts.subject ?? f.subject,
      values: { first_name: opts.first, preferences_url: opts.unsubscribeUrl, list_url: opts.listUrl, listing_edit_url: opts.listingEditUrl },
    });
  }
  const hi = opts.first ? `Hi ${esc(opts.first)},` : "Hi,";
  const p = (t: string, last: boolean) => `<p style="margin:0 0 ${last ? 20 : 14}px;color:#42566b">${esc(t)}</p>`;
  const body = `<h1 class="title" style="font:bold 28px/1.2 Arial,sans-serif;margin:0 0 12px;color:#0f3154">${esc(f.heading)}</h1>
<p style="margin:0 0 8px;color:#42566b">${hi}</p>
${f.paras.map((t, i) => p(t, i === f.paras.length - 1)).join("\n")}
${f.button ? button(esc(f.button.href), esc(f.button.text)) : ""}`;
  const foot = `<a style="color:#53657b" href="${esc(opts.unsubscribeUrl)}">Unsubscribe</a>`;
  return frame(f.heading, f.paras[0], body, foot, false, opts.heroSrc, opts.brand);
}
