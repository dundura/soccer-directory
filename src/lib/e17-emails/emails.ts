// The E17 emails (Neil's approved final pass, 2026-12-25) for Soccer Near Me + MyGuestPlayers senders, groups
// 15 (best-fit confirm / reminder / list), 17-18 (the ones E04 did not cover), 19 (inquiries), 20 (fundraisers)
// and 21 (club cold outreach). Copy is the pack's, word for word, with the sample values swapped for live ones.
// Each function returns the finished HTML; the senders keep their own subjects, recipients, BCC and attachments.
import { cap, e17First, e17Html, e17Preheader, namePrefix, quoted, type E17Block, type E17Brand, type E17Row, type E17Email, type E17Seg } from "./render";

const SNM = "https://www.soccer-near-me.com";
const PLAN_URL = "https://www.anytime-soccer.com/free-soccer-drills-for-kids";

/** Plain text of a paragraph's runs (for the preheader). */
const plain = (p: E17Seg[]) => p.map((s) => (typeof s === "string" ? s : s.b)).join("");
/** A link a visitor typed (video, highlights): https/http only, "https://" added when the scheme is missing. */
export function userUrl(v: unknown): string | null {
  const s = String(v ?? "").trim();
  if (!s || /\s/.test(s)) return null;
  const u = /^https?:\/\//i.test(s) ? s : /^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(s) ? `https://${s}` : null;
  return u && /^https?:\/\//i.test(u) ? u.replace(/^http:\/\//i, "https://") : null;
}
const mailto = (email: string) => ({ text: email.trim(), href: `mailto:${email.trim()}` });
const an = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");
/** "Midfielder" -> "midfielder"; "CB" / "Center Back" stay as typed only when they look like a code. */
const lowerWord = (w: string) => (/^[A-Z][a-z]+(\s[A-Za-z][a-z]+)*$/.test(w.trim()) ? w.trim().toLowerCase() : w.trim());
const singular = (noun: string) => noun.replace(/ies$/, "y").replace(/s$/, "");

// ── 15 MyGuestPlayers best fit ───────────────────────────────────────────────

export function bfConfirmHtml(o: { first: string; noun: string; count: number; confirmUrl: string }) {
  const p1 = `${namePrefix(o.first) ? namePrefix(o.first) + "your" : "Your"} ${singular(o.noun)} matches are ready. Confirm your email and we’ll send the list.`;
  return e17Html({
    brand: "mgp", hero: "185.jpg", heroAlt: "Confirm your email.", headline: "Your player’s best matches are one click away.", compact: true, subject: "Confirm your email to get your list", preheader: p1,
    blocks: [{ p: p1 }, { stats: [
      ...(o.count > 0 ? [{ num: `${o.count} ${o.count === 1 ? singular(o.noun) : o.noun}`, label: "Best matches", color: "#DFF7F7" }] : []),
      { num: "7 days", label: "Link stays active", color: "#E8F4FF" },
    ] }, { p: "If you didn’t ask for a list, you can ignore this email." }],
    cta: { text: "Confirm & get my list", href: o.confirmUrl },
  });
}

export function bfReminderHtml(o: { first: string; noun: string; count: number; confirmUrl: string }) {
  const p1 = `${namePrefix(o.first) ? namePrefix(o.first) + "here’s" : "Here’s"} your only reminder. Confirm your email and we’ll send the ${o.noun} that fit your player.`;
  return e17Html({
    brand: "mgp", hero: "186.jpg", heroAlt: "Your list is waiting.", headline: "One click gets you the list that fits your player.", subject: "Your list is waiting", preheader: p1,
    blocks: [{ p: p1 },
      ...(o.count > 0 ? [{ stats: [{ num: `${o.count} ${o.count === 1 ? singular(o.noun) : o.noun}`, label: "On your list", color: "#E8F4FF" }] }] : []),
      { p: "If you didn’t request a list, ignore this message." }],
    cta: { text: "Confirm & get my list", href: o.confirmUrl },
  });
}

/** age: the second tile ("U10" / "Boys born in 2016"), or null when the guide asks no age. */
export function bfListHtml(o: {
  subject: string; first: string; noun: string; count: number; loc: string; allLevels: boolean; pdfAttached: boolean;
  age: { num: string; label: string } | null; listUrl: string; changeUrl: string; unsubscribeUrl: string;
  hbcu?: boolean;
}) {
  const noun = o.count === 1 ? singular(o.noun) : o.noun;
  const where = o.loc && !/^anywhere$/i.test(o.loc) ? ` in ${o.loc}` : "";
  const tail = o.allLevels && o.pdfAttached ? " We included all levels and attached your list as a PDF."
    : o.allLevels ? " We included all levels." : o.pdfAttached ? " We attached your list as a PDF." : "";
  // Neil 2026-12-26: the name is its own line ("Matthew,"), then "Here are the ...".
  const hi = namePrefix(o.first).trim();
  const p1 = `Here ${o.count === 1 ? "is the" : "are the"} ${noun} that ${o.count === 1 ? "fits" : "fit"} your search${where}.${tail}`;
  return e17Html({
    brand: "mgp", hero: "187.jpg", heroAlt: `Your ${singular(o.noun)} matches.`, headline: "Start your search with the best fits for your player.", subject: o.subject, preheader: p1,
    blocks: [...(hi ? [{ p: hi }] : []), { p: p1 },
      // Neil 2026-12-28: on HBCU searches, say he went to Morehouse.
      ...(o.hbcu ? [{ p: "I went to Morehouse, so I know how special the HBCU experience is. I hope this list helps your player find the right fit." }] : []),
      { stats: [
      { num: `${o.count} ${noun}`, label: "Best matches", color: "#E3F8EE" },
      ...(o.age ? [{ ...o.age, color: "#FFF2D9" }] : []),
    ] }],   // Neil 2026-12-26: no "Want different matches?" line or "Change your answers" link
    cta: { text: "See my matches", href: o.listUrl },
    footer: { text: "Unsubscribe", href: o.unsubscribeUrl },
  });
}

// ── 17 Soccer Near Me accounts + listings ────────────────────────────────────

const PLAY_TYPES = new Set(["club", "team", "futsal", "futsal team", "tryout", "camp", "trainer", "guest", "guest play opportunity", "scrimmage"]);

export function listingLiveHtml(o: { first: string; listingName: string; type: string; listingUrl: string; subject: string }) {
  const see = o.type === "club" ? "the club in action" : o.type === "team" || o.type === "futsal" ? "the team in action" : "what you offer";
  const p1: E17Seg[] = [`${namePrefix(o.first) ? namePrefix(o.first) + "your" : "Your"} `, { b: o.listingName }, ` page is ready to share. Add photos and videos so families can see ${see}.`];
  return e17Html({
    brand: "snm", hero: "213.jpg", heroAlt: "Listing live.", headline: "Help families find you and see what you offer.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, { p: "Post updates to help families find you on Google. Share your link in our Facebook groups with a line about what you offer." }],
    cta: { text: "See my live listing", href: o.listingUrl },
  });
}

export function resetPasswordHtml(o: { first: string; resetUrl: string }) {
  const p2 = "We received a request to reset your Soccer Near Me password. Choose a new password below.";
  return e17Html({
    brand: "snm", hero: "215.jpg", heroAlt: "Reset your password.", headline: "Get back into your account.", subject: "Reset your password - Soccer Near Me", preheader: p2,
    blocks: [{ p: `Hi ${e17First(o.first) || "there"},` }, { p: p2 }, { stats: [{ num: "1 hour", label: "Link stays active", color: "#DFF7F7" }] },
      { p: "If you didn’t make this request, ignore the email." }],
    cta: { text: "Reset Password", href: o.resetUrl },
  });
}

export const FB_GROUP_LINKS = [
  { text: "Anytime Soccer Parents, Coaches & Players", href: `${SNM}/facebook-groups/anytime-soccer-parents-coaches-players` },
  { text: "Youth Soccer Coach", href: `${SNM}/facebook-groups/youth-soccer-coach` },
  { text: "Youth Soccer Guest Player Group", href: `${SNM}/facebook-groups/youth-soccer-guest-player-group` },
];

/** listingType: the cron's label ("club", "camp", "podcast"...). */
export function shareListingHtml(o: { first: string; listingName: string; listingType: string }) {
  const p1: E17Seg[] = [`${namePrefix(o.first) ? namePrefix(o.first) + "help" : "Help"} families find `, { b: o.listingName }, `. Join a Facebook group below, then share your listing with a short note about your ${o.listingType}.`];
  return e17Html({
    brand: "snm", hero: "216.jpg", heroAlt: "Share your club.", headline: "Reach thousands of soccer families.", subject: "Share Your Listing With Thousands of Soccer Families", preheader: plain(p1),
    blocks: [{ p: p1 }, { stats: [{ num: "1 post", label: "Approved each day", color: "#E8F4FF" }] },
      { p: `Check your photos before you share. Choose a clear shot that shows ${PLAY_TYPES.has(o.listingType) ? "what practice looks like" : "what you offer"}.` }],
    links: FB_GROUP_LINKS,
    cta: { text: "Find families on Soccer Near Me", href: SNM },
  });
}

export function reviewInviteHtml(o: { first: string; listingName: string; listingType: string; reviewUrl: string; subject: string }) {
  const p1: E17Seg[] = [`${namePrefix(o.first) ? namePrefix(o.first) + "the" : "The"} owner of the `, { b: o.listingName }, ` listing invited you to leave a review. Your experience can help other families ${o.listingType === "club" ? "choose a club" : "decide"}.`];
  return e17Html({
    brand: "snm", hero: "217.jpg", heroAlt: "Your review.", headline: "Your experience can help other families.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, { p: "If you weren’t expecting this, you can ignore it." }],
    cta: { text: "Write Your Review", href: o.reviewUrl },
  });
}

export function newReviewHtml(o: { reviewerName: string; reviewerRole: string; listingName: string; rating: number; reviewText: string; approveUrl: string; rejectUrl: string; subject: string }) {
  const role = String(o.reviewerRole || "").trim().toLowerCase();
  const p1: E17Seg[] = [`${o.reviewerName.trim()}${role ? `, ${an(role)} ${role},` : ""} reviewed `, { b: o.listingName }, "."];
  const text = o.reviewText.trim();
  return e17Html({
    brand: "snm", hero: "218.jpg", heroAlt: "New review.", headline: "You choose which reviews families see.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, { stats: [{ num: `${o.rating} of 5`, label: "Star rating", color: "#FFF2D9" }] },
      ...(text ? [{ p: { b: quoted(text) } }] : []),
      { p: text ? "Review the comment before you decide whether to publish it." : "Review it before you decide whether to publish it." }],
    links: [{ text: "Approve review", href: o.approveUrl }, { text: "Reject review", href: o.rejectUrl }],
  });
}

export function reviewCommentHtml(o: { first: string; commenter: string; clubName: string; body: string; subject: string }) {
  const lead = `${namePrefix(o.first)}${o.commenter.trim()} replied to your review of `;
  const p1: E17Seg[] = [namePrefix(o.first) ? lead : cap(lead), { b: o.clubName }, "."];
  return e17Html({
    brand: "snm", hero: "219.jpg", heroAlt: "New reply.", headline: "Keep the conversation going.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, { p: { b: quoted(o.body) } }],
  });
}

// ── 18 MyGuestPlayers ────────────────────────────────────────────────────────

export function quickPostReplyHtml(o: { name: string; postTitle: string; message: string; postUrl: string; subject: string }) {
  const p1: E17Seg[] = [`${o.name.trim()} replied to your Quick Post, `, { b: o.postTitle }, "."];
  const p2 = quoted(o.message);
  return e17Html({
    brand: "mgp", hero: "226.jpg", heroAlt: "Post reply.", headline: "Answer them right from your inbox.", subject: o.subject, preheader: e17Preheader(`${plain(p1)} ${p2}`, 132),
    blocks: [{ p: p1 }, { p: p2 }, { p: `Reply to this email to answer ${e17First(o.name)} directly. Open your post to edit it, mark it filled or delete it.` }],
    cta: { text: "View your post", href: o.postUrl },
  });
}

/** A guest request's details as a table (Neil 2026-12-26: "the information needs to be more of a table"). */
function guestRows(o: { playerName: string; parentName: string; email: string }, pos: string, team: string, event: string, phone: string, video: string | null | undefined): E17Row[] {
  const email = String(o.email ?? "").trim();
  return [
    { label: "Player", value: o.playerName.trim() },
    ...(pos ? [{ label: "Position", value: cap(pos) }] : []),
    ...(team ? [{ label: "Team", value: team }] : []),
    ...(event ? [{ label: "Event", value: event.replace(/^the\s+/i, "") }] : []),
    { label: "Parent", value: o.parentName.trim() },
    ...(phone ? [{ label: "Phone", value: phone }] : []),
    ...(email ? [{ label: "Email", value: email, href: `mailto:${email}` }] : []),
    ...(video ? [{ label: "Highlights", value: "Watch video", href: video }] : []),
  ];
}

export function guestRequestHtml(o: {
  parentName: string; playerName: string; position: string; teamName: string; tournament: string; email: string;
  phone?: string; videoLink?: string; message?: string; listingUrl: string; subject: string;
}) {
  const pos = lowerWord(o.position);
  const team = String(o.teamName ?? "").trim();
  const event = String(o.tournament ?? "").trim();
  const p1: E17Seg[] = [`${o.parentName.trim()} requested a spot for `, { b: o.playerName.trim() },
    `, ${an(pos)} ${pos}${team ? `, on ${team}` : ""}${event ? ` at the ${event.replace(/^the\s+/i, "")}` : ""}.`];
  const phone = String(o.phone ?? "").trim();
  const msg = String(o.message ?? "").trim();
  const video = userUrl(o.videoLink);
  return e17Html({
    brand: "mgp", hero: "227.jpg", heroAlt: "Guest request.", headline: "A player wants to fill your open spot.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: `${o.parentName.trim()} requested a spot for their player.` }, { table: guestRows(o, pos, team, event, phone, video) }, ...(msg ? [{ p: quoted(msg) }] : [])],
    cta: { text: "View Listing", href: o.listingUrl },
  });
}

// ── 19 Inquiries ─────────────────────────────────────────────────────────────

/** The generic listing contact form (/api/contact). parentContact: a player or guest listing (the recipient is the
 *  player's parent). */
export function listingInquiryHtml(o: {
  brand: E17Brand; type: string; listingName: string; senderName: string; senderEmail: string; message: string;
  eventTitle?: string; videoUrl?: string; listingUrl: string; subject: string;
}) {
  const parent = o.type === "player" || o.type === "guestpost";
  const p1: E17Seg[] = parent
    ? [`You’re the parent contact for ${o.listingName.replace(/\.$/, "")}. ${o.senderName.trim()} sent this message.`]
    : [`${o.senderName.trim()} asked about your `, { b: o.listingName }, " listing."];
  const event = String(o.eventTitle ?? "").replace(/\s+/g, " ").trim();
  const video = userUrl(o.videoUrl);
  const hero = parent ? (o.type === "player" && o.brand === "snm" ? ["230.jpg", "Player inquiry."] : ["229.jpg", "Guest inquiry."])
    : o.type === "guest" ? ["229.jpg", "Guest inquiry."] : ["228.jpg", "Club inquiry."];
  return e17Html({
    brand: o.brand, hero: hero[0], heroAlt: hero[1], headline: parent ? "Someone wants to connect about your player." : "Someone is interested in what you offer.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, ...(event ? [{ p: [{ b: "Event" }, ` · ${event}`] }] : []), { p: quoted(o.message) }],
    links: [mailto(o.senderEmail), video && { text: "Watch the video", href: video }],
    cta: { text: "View Listing", href: o.listingUrl },
  });
}

export function playerProfileInquiryHtml(o: { playerName: string; senderName: string; senderEmail: string; team?: string; message: string; profileUrl: string; subject: string }) {
  const team = String(o.team ?? "").trim();
  const p1: E17Seg[] = [`${o.senderName.trim()}${team ? ` from ${team}` : ""} contacted you through `, { b: `${o.playerName}’s` }, " player profile."];
  return e17Html({
    brand: "snm", hero: "230.jpg", heroAlt: "Player inquiry.", headline: "Your player’s profile is getting noticed.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, { p: quoted(o.message) }],
    links: [mailto(o.senderEmail)],
    cta: { text: "View Profile", href: o.profileUrl },
  });
}

export type SocialKind = "blog" | "podcast" | "youtube" | "facebook" | "instagram" | "tiktok";
const SOCIAL: Record<SocialKind, { lead: string; after: string; topic?: string; hero: string; alt: string; headline: string; cta: string }> = {
  blog: { lead: " wrote about the ", after: " blog.", topic: "Topic", hero: "231.jpg", alt: "Blog inquiry.", headline: "Someone wants to connect with your blog.", cta: "View Blog" },
  podcast: { lead: " would like to be a guest on the ", after: " podcast.", topic: "Topic", hero: "232.jpg", alt: "Guest request.", headline: "A new guest wants to be on your show.", cta: "View Podcast" },
  youtube: { lead: " wants to work with your ", after: " YouTube channel.", topic: "Idea", hero: "233.jpg", alt: "Channel collab.", headline: "A new idea to grow your channel.", cta: "View Channel" },
  facebook: { lead: " sent a note to the admin of the ", after: " Facebook group.", hero: "234.jpg", alt: "Group inquiry.", headline: "Someone wants to connect with your group.", cta: "View Group" },
  instagram: { lead: " contacted the owner of the ", after: " Instagram page.", hero: "235.jpg", alt: "Page inquiry.", headline: "Someone wants to connect with your page.", cta: "View Page" },
  tiktok: { lead: " contacted the owner of the ", after: " TikTok page.", hero: "236.jpg", alt: "Page inquiry.", headline: "Someone wants to connect with your page.", cta: "View Page" },
};

/** The blog / podcast / YouTube / Facebook group / Instagram / TikTok listing contact forms. */
export function socialContactHtml(kind: SocialKind, o: { listingName: string; senderName: string; senderEmail: string; topic?: string; message: string; listingUrl: string; subject: string }) {
  const k = SOCIAL[kind];
  const p1: E17Seg[] = [`${o.senderName.trim()}${k.lead}`, { b: o.listingName }, k.after];
  const topic = k.topic ? String(o.topic ?? "").trim() : "";
  return e17Html({
    brand: "snm", hero: k.hero, heroAlt: k.alt, headline: k.headline, subject: o.subject, preheader: e17Preheader(`${plain(p1)}${topic ? ` ${k.topic} · ${topic}` : ""}`),
    blocks: [{ p: p1 }, ...(topic ? [{ p: [{ b: k.topic! }, ` · ${topic}`] as E17Seg[] }] : []), { p: quoted(o.message) }],
    links: [mailto(o.senderEmail)],
    cta: { text: k.cta, href: o.listingUrl },
  });
}

export function tripInquiryHtml(o: {
  parentName: string; playerName: string; tripName: string; destination: string; email: string; phone?: string; playerAge?: string;
  message?: string; listingUrl: string; subject: string;
}) {
  const dest = String(o.destination ?? "").trim();
  const p1: E17Seg[] = [`${o.parentName.trim()} asked about the `, { b: o.tripName }, `${dest ? ` to ${dest}` : ""} for ${o.playerName.trim()}.`];
  const age = String(o.playerAge ?? "").trim();
  const phone = String(o.phone ?? "").trim();
  const msg = String(o.message ?? "").trim();
  const tiles = [
    ...(age ? [{ num: /^\d+$/.test(age) ? `${age} years` : age, label: "Player age", color: "#F1EBFF" }] : []),
    ...(phone ? [{ num: phone, label: "Parent phone", color: "#FFEBEF" }] : []),
  ];
  return e17Html({
    brand: "snm", hero: "237.jpg", heroAlt: "Trip inquiry.", headline: "A family is interested in your trip.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, ...(tiles.length ? [{ stats: tiles }] : []), ...(msg ? [{ p: quoted(msg) }] : [])],
    links: [mailto(o.email)],
    cta: { text: "View Listing", href: o.listingUrl },
  });
}

// ── 20 Fundraisers ───────────────────────────────────────────────────────────

export function fundraiserInviteHtml(o: { title: string; acceptUrl: string; subject: string }) {
  const p1: E17Seg[] = ["You’re invited to join the ", { b: o.title }, " on Soccer Near Me."];
  return e17Html({
    brand: "snm", hero: "238.jpg", heroAlt: "Join the roster.", headline: "Let supporters donate on your behalf.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, { p: "Your name will appear on the fundraiser page so supporters can donate on your behalf. If you didn’t expect this invite, ignore it." }],
    cta: { text: "Join the Roster", href: o.acceptUrl },
  });
}

export function fundraiserAddedHtml(o: { title: string; fundraiserUrl: string; subject: string }) {
  const p1: E17Seg[] = ["Your request to join the ", { b: o.title }, " was approved."];
  return e17Html({
    brand: "snm", hero: "239.jpg", heroAlt: "You’re in.", headline: "Supporters can now donate on your behalf.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, { p: "You’re on the fundraiser page. Supporters can now donate on your behalf." }],
    cta: { text: "View Fundraiser", href: o.fundraiserUrl },
  });
}

export function fundraiserRosterRequestHtml(o: { playerName: string; title: string; position?: string; ageGroup?: string; editUrl: string; subject: string }) {
  const p1: E17Seg[] = [`${o.playerName.trim()} asked to join the `, { b: o.title }, "."];
  const age = String(o.ageGroup ?? "").trim();
  const pos = String(o.position ?? "").trim();
  const blocks: E17Block[] = [{ p: p1 }];
  if (age) blocks.push({ stats: [{ num: age, label: "Age group", color: "#E8F4FF" }] });
  if (pos) blocks.push({ p: [{ b: "Position" }, ` · ${pos}`] });
  blocks.push({ p: `Review ${e17First(o.playerName)}’s request to join the roster.` });
  return e17Html({
    brand: "snm", hero: "240.jpg", heroAlt: "Roster request.", headline: "Grow your fundraiser roster.", subject: o.subject, preheader: plain(p1),
    blocks, cta: { text: "Review Request", href: o.editUrl },
  });
}

export function donorThankYouHtml(o: { donorName: string; title: string; amount: string; onBehalfOf?: string | null; message?: string | null; fundraiserUrl: string; subject: string }) {
  const behalf = String(o.onBehalfOf ?? "").trim();
  const msg = String(o.message ?? "").trim();
  const name = String(o.donorName ?? "").trim();
  const p1: E17Seg[] = [name ? `${name}, we received your gift to the ` : "We received your gift to the ", { b: o.title }, `${behalf ? ` on behalf of ${behalf}` : ""}.`];
  return e17Html({
    brand: "snm", hero: "241.jpg", heroAlt: "Thank you.", headline: "Your donation is confirmed.", subject: o.subject, preheader: plain(p1),
    blocks: [{ p: p1 }, { stats: [{ num: o.amount, label: "Donation confirmed", color: "#E3F8EE" }] },
      ...(msg ? [{ p: `Your message was ${quoted(msg)}` }] : []),
      { p: "Keep this confirmation. Your donation may not be tax-deductible where you live." }],
    links: [{ text: "Fundraiser Terms & Conditions", href: `${SNM}/fundraiser/terms` }],
    cta: { text: "View Fundraiser", href: o.fundraiserUrl },
  });
}

export function coachNewDonationHtml(o: { donorName: string; donorEmail: string; title: string; amount: string; onBehalfOf?: string | null; message?: string | null; fundraiserUrl: string; subject: string }) {
  const behalf = String(o.onBehalfOf ?? "").trim();
  const msg = String(o.message ?? "").trim();
  const p1: E17Seg[] = [`${String(o.donorName ?? "").trim() || "Someone"} donated to the `, { b: o.title }, `${behalf ? ` on behalf of ${behalf}` : ""}.`];
  return e17Html({
    brand: "snm", hero: "242.jpg", heroAlt: "New donation.", headline: "Your fundraiser just grew.", subject: o.subject, preheader: e17Preheader(`${plain(p1)}${msg ? ` ${quoted(msg)}` : ""}`),
    blocks: [{ p: p1 }, ...(msg ? [{ p: quoted(msg) }] : []),
      { stats: [{ num: o.amount, label: "Donation", color: "#FFF2D9" }, { num: "10%", label: "Platform fee", color: "#F1EBFF" }] },
      { p: "Your connected Stripe account will receive the balance after the platform fee and Stripe processing fees." }],
    links: [o.donorEmail ? mailto(o.donorEmail) : null],
    cta: { text: "View Fundraiser", href: o.fundraiserUrl },
  });
}

// ── 21 Club cold outreach (from Neil) ────────────────────────────────────────

const hi = (contactName?: string | null) => `Hi ${e17First(contactName) || "there"},`;

/** Where a cold email's Unsubscribe link goes when the sender gives none (the Focus preview only; the real senders
 *  always pass the signed link from src/lib/cold-unsubscribe.ts). */
export const COLD_UNSUBSCRIBE_PAGE = `${SNM}/api/cold/unsubscribe`;

export function coldHtml(n: number, o: { club: string; contactName?: string | null; subject: string; unsubscribeUrl?: string }): string {
  return e17Html({ ...coldEmail(n, o), footer: { text: "Unsubscribe", href: o.unsubscribeUrl || COLD_UNSUBSCRIBE_PAGE } });
}

function coldEmail(n: number, o: { club: string; contactName?: string | null; subject: string }): E17Email {
  const club = o.club.trim();
  const sign = { p: "Neil" };
  switch (n) {
    case 1: {
      const p = `I started a Facebook group for soccer parents, then built Soccer Near Me to help them compare clubs. Would ${club} like a free listing?`;
      return {
        brand: "snm", hero: "243.jpg", heroAlt: "Feature your club.", headline: "Help more soccer families find your club.", subject: o.subject, preheader: e17Preheader(p),
        blocks: [{ p: hi(o.contactName) }, { p }, { stats: [{ num: "100,000", label: "Group members", color: "#F1EBFF" }] },
          { p: "Reply and I’ll draft the page for you. Once it’s live, I’ll share it with the group so families can contact you directly." }, sign],
        links: [{ text: "Facebook group", href: "https://www.facebook.com/groups/guestplayers" }],
        cta: { text: "See a sample listing", href: `${SNM}/clubs/kc-legends` },
      };
    }
    case 2: {
      const p = `Clubs in the directory also get a blog feature. I’ll write the first draft for ${club}. You tell me what to change.`;
      return {
        brand: "snm", hero: "244.jpg", heroAlt: "Your club’s story.", headline: "Get a club feature without writing it yourself.", subject: o.subject, preheader: e17Preheader(p),
        blocks: [{ p: hi(o.contactName) }, { p }, { p: "Nothing goes live until you approve it. Then I’ll share it with the group. Reply if you’d like to get started." }, sign],
        cta: { text: "Read the sample feature", href: `${SNM}/blog/kc-legends-soccer-revolutionizing-player-development` },
      };
    }
    case 3: {
      const p = "The listing is there whenever you want it. In the meantime, here’s a plan you can send to your families.";
      return {
        brand: null, hero: "245.jpg", heroAlt: "For your families.", headline: "Give your players a free plan to train at home.", subject: o.subject, preheader: p,
        blocks: [{ p: hi(o.contactName) }, { p }, { stats: [{ num: "7 days", label: "Free training plan", color: "#DFF7F7" }] },
          { p: "Players can press play and follow along at home. It’s free to keep." }, sign],
        cta: { text: "Get the free 7-day plan", href: PLAN_URL },
      };
    }
    case 4: {
      const p = "Here’s a ball mastery session from last week’s plan. Players can follow along at home. Share the plan with your families if it helps.";
      return {
        brand: null, hero: "246.jpg", heroAlt: "Try a session.", headline: "Give your players a session they can do at home.", subject: o.subject, preheader: p,
        blocks: [{ p: hi(o.contactName) }, { p }, { stats: [{ num: "7 days", label: "Free sample plan", color: "#E8F4FF" }, { num: "1 season", label: "Free team offer", color: "#E3F8EE" }] },
          { p: "Want to try the full program and see who trains between practices? Reply and I’ll set up your team." }, sign],
        links: [{ text: "Beginner Ball Mastery", href: "https://youtu.be/4ZBEfaLB7rM" }],
        cta: { text: "Share the free 7-day plan", href: PLAN_URL },
      };
    }
    case 5: {
      const p = `It sounds like the timing may be off. If you’d still like a free Soccer Near Me listing for ${club}, reply and I’ll draft it.`;
      return {
        brand: "snm", hero: "247.jpg", heroAlt: "An open offer.", headline: "Your free listing is here when you’re ready.", subject: o.subject, preheader: e17Preheader(p),
        blocks: [{ p: hi(o.contactName) }, { p }, { p: "Your team can also try Anytime Soccer Training free this season. Let me know if you’re interested." }, sign],
      };
    }
    default:
      throw new Error(`E17 cold email ${n} does not exist`);
  }
}
