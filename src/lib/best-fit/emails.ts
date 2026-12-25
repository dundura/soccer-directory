// "Find my best fit" emails (Neil 2026-12-24): a short confirm email (double opt-in), then the list
// of 10. Same look as the MyGuestPlayers welcome email: white card, navy text, red buttons, navy foot.

export const BF_SITE = "https://myguestplayers.com";
const LOGO = `${BF_SITE}/myguestplayers-assets/brand/homepage-ring-logo-header.png`;
const WORDMARK = `${BF_SITE}/myguestplayers-assets/brand/wordmark-exact.png`;
export const BF_LINKS = {
  browse: `${BF_SITE}/browse`,
  player: `${BF_SITE}/guest-play/posts/new?kind=player`,
  team: `${BF_SITE}/guest-play/posts/new?kind=team`,
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function frame(title: string, preheader: string, body: string, footNote: string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>@media only screen and (max-width:520px){.pad{padding:22px 18px 12px!important}.title{font-size:24px!important}.crest{width:40px!important;height:40px!important}}</style></head>
<body style="margin:0;background:#f2f6fa;font-family:Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f6fa"><tr><td align="center" style="padding:16px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fff;border-radius:15px;overflow:hidden;color:#0f3154;font:16px/1.5 Arial,sans-serif">
<tr><td align="center" style="padding:20px 20px 16px;border-bottom:4px solid #DC373E"><a href="${BF_SITE}"><img src="${LOGO}" alt="MyGuestPlayers" width="200" style="display:block;width:200px;height:auto;border:0"></a></td></tr>
<tr><td class="pad" style="padding:26px 28px 22px">${body}</td></tr>
<tr><td align="center" style="padding:13px;background:#0f3154;font:14px/1.5 Arial;color:#fff"><a style="color:#fff;text-decoration:none" href="${BF_SITE}"><b>MyGuestPlayers.com</b></a></td></tr></table>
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
