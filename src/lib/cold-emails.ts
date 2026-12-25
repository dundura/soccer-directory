// Cold outreach to clubs — subjects, timing and senders in one place; the bodies are E17 (see below).
//
// Ported from the GHL templates. The merge fields become arguments:
//   contact first name -> contactName, falling back to "there"
//   company name       -> the club name

import { coldHtml } from "@/lib/e17-emails/emails";

export const SENDER_NAME = "Neil Crawford";

// Resend will only send from a verified domain, and soccer-near-me.com is the
// only one on the account — a From of neil@anytime-soccer.com is rejected
// outright. Replies still reach Neil there via REPLY_TO. Change SENDER_EMAIL
// once anytime-soccer.com is verified in Resend.
export const SENDER_EMAIL = "neil@soccer-near-me.com";
export const REPLY_TO = "neil@anytime-soccer.com";
export const BCC = "neil@anytime-soccer.com";

// The email bodies are the E17 design (Neil's approved final pass, 2026-12-25): src/lib/e17-emails/emails.ts coldHtml.
// The links they carry (sample listing, sample blog feature, the 7-Day Plan, the sample session, the Facebook group)
// live there too.

export type ColdEmail = {
  n: number;
  name: string;
  timing: string;
  subject: (club?: string) => string;
  /** unsubscribeUrl: the signed link from coldUnsubscribeUrl() (server only). Left out, only for the Focus preview. */
  html: (club: string, clubEmail: string, contactName?: string | null, unsubscribeUrl?: string) => string;
};

export const COLD_EMAILS: ColdEmail[] = [
  {
    n: 1,
    name: "SNM Cold 1 — Free club listing",
    timing: "Day 0",
    subject: (club) => `Listing ${club} on Soccer Near Me`,
    html: (club, _clubEmail, contactName, unsubscribeUrl) => coldHtml(1, { club, contactName, unsubscribeUrl, subject: COLD_EMAILS[0].subject(club) }),
  },
  {
    n: 2,
    name: "SNM Cold 2 — Blog write-up",
    timing: "4–5 days after email 1, non-repliers only",
    subject: (club) => `Re: Listing ${club} on Soccer Near Me`,
    html: (club, _clubEmail, contactName, unsubscribeUrl) => coldHtml(2, { club, contactName, unsubscribeUrl, subject: COLD_EMAILS[1].subject(club) }),
  },
  {
    n: 3,
    name: "SNM Cold 3 — Free 7-Day Training Plan",
    timing: "After the listing thread has run its course",
    // A different reason for writing, so a new subject and a new thread rather
    // than a third message stacked under the listing conversation.
    subject: () => "Something for your players",
    html: (club, _clubEmail, contactName, unsubscribeUrl) => coldHtml(3, { club, contactName, unsubscribeUrl, subject: COLD_EMAILS[2].subject(club) }),
  },
  {
    n: 4,
    name: "SNM Cold 4 — Sample session",
    timing: "About a week after email 3",
    // Names what they get, not what it costs them to read. "If you'd rather
    // watch than read" concedes the last email was a chore before this one is
    // even open.
    subject: () => "A session your players can do at home",
    html: (club, _clubEmail, contactName, unsubscribeUrl) => coldHtml(4, { club, contactName, unsubscribeUrl, subject: COLD_EMAILS[3].subject(club) }),
  },
  {
    n: 5,
    name: "SNM Cold 5 — Should I close this out?",
    timing: "Last touch. Nothing follows it.",
    // The exit, offered rather than chased. A question they can answer in one
    // word is what gets a reply out of somebody who has ignored four emails.
    subject: () => "Should I close this out?",
    html: (club, _clubEmail, contactName, unsubscribeUrl) => coldHtml(5, { club, contactName, unsubscribeUrl, subject: COLD_EMAILS[4].subject(club) }),
  },
];

export const getColdEmail = (n: number) => COLD_EMAILS.find((e) => e.n === n) || null;

/** The column on cold_outreach that records touch n. */
export const sentAtColumn = (n: number) => `email${n}_sent_at`;

/** The status a club is in once touch n has gone. */
export const sentStatus = (n: number) => `sent_${n}`;
