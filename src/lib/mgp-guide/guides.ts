// The MyGuestPlayers free guides (server only). Each guide is one sequence in mgp_guide_leads, with its own emails,
// sender name, popup ids and Evergreen source; the store, sign-up route, unsubscribe link and crons are shared.
//   guest-top10     "Top 10 Tournaments and College Showcases to Guest Play In" (guest play pages, live 2026-12-25)
//   find-your-club  "Find Your Club: Top-Ranked Youth Soccer Clubs in Every State." (club pages)
//   futsal-clubs    "Top Youth Futsal Clubs in the U.S." (futsal pages)
//   pro-rel         "The case for and against promotion and relegation in US soccer." (myguestplayers.com/promotion-and-relegation;
//                   preview 2026-12-25, 5 draft emails)
import { GUIDE_FROM, GUIDE_FROM_ADDRESS, GUIDE_REPLY_TO, guideEmailHtml } from "./emails";
import { GUEST_SCHEDULE, type GuideSchedule } from "./sequence";
import { CLUB_GUIDE_FROM_NAME, clubGuideEmailHtml } from "./club/emails";
import { CLUB_SCHEDULE } from "./club/sequence";
import { FUTSAL_GUIDE_FROM_NAME, futsalGuideEmailHtml } from "./futsal/emails";
import { FUTSAL_SCHEDULE } from "./futsal/sequence";
import { PROREL_GUIDE_FROM_NAME, prorelGuideEmailHtml } from "./prorel/emails";
import { PROREL_SCHEDULE } from "./prorel/sequence";

export type GuideId = "guest-top10" | "find-your-club" | "futsal-clubs" | "pro-rel";

export type GuideDef = GuideSchedule & {
  id: GuideId;
  lastStep: number;
  from: string;
  replyTo: string;
  /** daily-bcc key prefix: each step's key is `<prefix>:<step>`, and Neil gets the first send of each key per day. */
  bccKeyPrefix: string;
  /** email_leads.source for a sign-up. */
  leadSource: string;
  /** mgp_popup_events.popup for the popup and the inline card. */
  popups: { popup: string; card: string };
  /** source sent to AST-back /newsletters/signup at the Evergreen hand-off. */
  evergreenSource: string;
  /** Someone already in another guide sequence or the SNM/MGP / best-fit follow-ups gets email 1 (the PDF they asked
   *  for) and no more from this guide, so nobody gets two series at once (03 brief). The guest guide predates the rule. */
  dedupeOtherSequences: boolean;
  unsubscribedMessage: string;
  render: (step: number, v: { first: string | null | undefined; unsubscribeUrl: string; state?: string | null; unlockUrl?: string; accessToken?: string }) => { subject: string; html: string };
};

export const GUEST_GUIDE: GuideDef = {
  ...GUEST_SCHEDULE,
  id: "guest-top10",
  lastStep: GUEST_SCHEDULE.emails[GUEST_SCHEDULE.emails.length - 1].step,
  from: GUIDE_FROM,
  replyTo: GUIDE_REPLY_TO,
  bccKeyPrefix: "mgp-guide", // keys mgp-guide:<step>, as on master (f7a41d37)
  leadSource: "mgp-guide-top10",
  popups: { popup: "guide-top10-popup", card: "guide-top10-card" },
  evergreenSource: "mgp-guest-play-guide",
  dedupeOtherSequences: false,
  unsubscribedMessage: "You're unsubscribed. We won't send you these guest play emails again.",
  render: (step, v) => guideEmailHtml(step, v),
};

export const CLUB_GUIDE: GuideDef = {
  ...CLUB_SCHEDULE,
  id: "find-your-club",
  lastStep: CLUB_SCHEDULE.emails[CLUB_SCHEDULE.emails.length - 1].step,
  from: `${CLUB_GUIDE_FROM_NAME} <${GUIDE_FROM_ADDRESS}>`,
  replyTo: GUIDE_REPLY_TO,
  bccKeyPrefix: "mgp-club-guide", // keys mgp-club-guide:<step>
  leadSource: "mgp-guide-find-your-club",
  popups: { popup: "guide-clubs-popup", card: "guide-clubs-card" },
  evergreenSource: "mgp-find-your-club-guide",
  dedupeOtherSequences: true,
  unsubscribedMessage: "You're unsubscribed. We won't send you these club guide emails again.",
  render: (step, v) => clubGuideEmailHtml(step, v),
};

export const FUTSAL_GUIDE: GuideDef = {
  ...FUTSAL_SCHEDULE,
  id: "futsal-clubs",
  lastStep: FUTSAL_SCHEDULE.emails[FUTSAL_SCHEDULE.emails.length - 1].step,
  from: `${FUTSAL_GUIDE_FROM_NAME} <${GUIDE_FROM_ADDRESS}>`,
  replyTo: GUIDE_REPLY_TO,
  bccKeyPrefix: "mgp-futsal-guide", // keys mgp-futsal-guide:<step>
  leadSource: "mgp-guide-futsal-clubs",
  popups: { popup: "guide-futsal-popup", card: "guide-futsal-card" },
  evergreenSource: "mgp-futsal-guide",
  dedupeOtherSequences: true,
  unsubscribedMessage: "You're unsubscribed. We won't send you these futsal guide emails again.",
  render: (step, v) => futsalGuideEmailHtml(step, v),
};

export const PROREL_GUIDE: GuideDef = {
  ...PROREL_SCHEDULE,
  id: "pro-rel",
  lastStep: PROREL_SCHEDULE.emails[PROREL_SCHEDULE.emails.length - 1].step,
  from: `${PROREL_GUIDE_FROM_NAME} <${GUIDE_FROM_ADDRESS}>`,
  replyTo: GUIDE_REPLY_TO,
  bccKeyPrefix: "mgp-prorel-guide", // keys mgp-prorel-guide:<step>
  leadSource: "mgp-guide-prorel",
  popups: { popup: "guide-prorel-popup", card: "guide-prorel-card" },
  evergreenSource: "mgp-prorel-guide",
  dedupeOtherSequences: true,
  unsubscribedMessage: "You're unsubscribed. We won't send you these promotion and relegation guide emails again.",
  render: (step, v) => prorelGuideEmailHtml(step, v),
};

export const GUIDES: readonly GuideDef[] = [GUEST_GUIDE, CLUB_GUIDE, FUTSAL_GUIDE, PROREL_GUIDE];
export const guideById = (id: unknown): GuideDef | null => GUIDES.find((g) => g.id === id) ?? null;
export const guideBySequence = (seq: unknown): GuideDef | null => GUIDES.find((g) => g.sequence === seq) ?? null;
/** Every popup id the event route accepts. */
export const GUIDE_POPUP_IDS = new Set(GUIDES.flatMap((g) => [g.popups.popup, g.popups.card]));
