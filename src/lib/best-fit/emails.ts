// "Find my best fit" emails (Neil 2026-12-24): a short confirm email (double opt-in), then the list
// of 10. Same look as the MyGuestPlayers welcome email: white card, navy text, red buttons, navy foot.

export const BF_SITE = "https://myguestplayers.com";
const LOGO = `${BF_SITE}/myguestplayers-assets/brand/homepage-ring-logo-header.png`;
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

/** Email 2: the list is ready (sent after the confirm click). Links to the saved list on the site. */
export function listEmailHtml(opts: { first: string; guideName: string; count: number; answersLine: string; listUrl: string; unsubscribeUrl: string }) {
  const title = `Your ${opts.count} best-fit ${esc(opts.guideName)} are ready`;
  const hi = opts.first ? `<p style="margin:0 0 6px;color:#42566b">Hi ${esc(opts.first)},</p>` : "";
  const body = `<h1 class="title" style="font:bold 28px/1.2 Arial,sans-serif;margin:0 0 10px;color:#0f3154">${title}</h1>
${hi}<p style="margin:0 0 20px;color:#42566b;font-size:15px">${esc(opts.answersLine)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 22px"><tr><td align="center" bgcolor="#DC373E" style="border-radius:999px"><a href="${esc(opts.listUrl)}" style="display:inline-block;color:#fff;text-decoration:none;font:bold 19px/1.2 Arial;padding:17px 44px;border-radius:999px">See my matches</a></td></tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" bgcolor="#FFF2EF" style="border-radius:12px;margin:6px 0 6px"><tr><td style="padding:18px 18px 14px">
<div style="font:bold 12px/1.4 Arial;letter-spacing:1.4px;text-transform:uppercase;color:#50627a">Next step</div>
<div style="font:bold 18px/1.3 Arial;color:#0f3154;margin:4px 0 6px">Guest play is the fastest way to get seen</div>
<div style="font:15px/1.5 Arial;color:#42566b;margin:0 0 12px">Teams post open guest spots for tournaments and showcases every week. Post your player so these clubs can find you.</div>
${button(BF_LINKS.player, "Post your player")}
<p style="margin:10px 0 0;text-align:center"><a href="${BF_LINKS.browse}" style="color:#0f3154;font:bold 15px Arial">Find a guest player spot &rarr;</a></p>
</td></tr></table>`;
  return frame(`Your best-fit ${opts.guideName}`, `Your ${opts.count} matches are ready. One tap to see them.`, body,
    `You asked for this list on MyGuestPlayers. We'll also send occasional guest-player tips. <a href="${esc(opts.unsubscribeUrl)}" style="color:#53657b">Unsubscribe</a>`);
}
