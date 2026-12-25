// Unit checks for the MyGuestPlayers guide sequence (src/lib/mgp-guide): day math, the January 31, 2027 skip of
// email 4, no duplicate enrollments, unsubscribe, the Evergreen hand-off timing, and every email rendering through the
// real path (database and Resend stubbed in memory; nothing is sent).
//   npx tsx --test scripts/test-mgp-guide-sequence.mts
//   GUIDE_SAMPLES_DIR="C:/.../samples" npx tsx --test scripts/test-mgp-guide-sequence.mts   (also writes the 7 emails)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

process.env.BEST_FIT_SECRET ||= "test-secret-not-real";
process.env.DATABASE_URL ||= "postgresql://stub:stub@stub.invalid/stub";

const seq = await import("../src/lib/mgp-guide/sequence");
const store = await import("../src/lib/mgp-guide/store");
const routes = await import("../src/lib/mgp-guide/routes");
const { GUIDE_EMAILS, nextGuideAction, guideEvergreenDue, day9Expired } = seq;

const DAY = 86400_000;
const H = 3600_000;
const t = (iso: string) => Date.parse(iso);

/** Runs the cron rules day by day (one run a day at 15:30 UTC) and returns what happened on which day. */
function simulate(startIso: string, days = 40, unsubscribeOnDay?: number) {
  const row: { started_at: string; step: number; sent_at: string | null; unsubscribed_at: string | null; done_at: string | null } =
    { started_at: startIso, step: 1, sent_at: startIso, unsubscribed_at: null, done_at: null }; // email 1 went at sign-up
  const log: string[] = ["day 0: send 1"];
  const start = t(startIso);
  const firstRun = new Date(start); firstRun.setUTCHours(15, 30, 0, 0);
  for (let d = 0; d <= days; d++) {
    const now = firstRun.getTime() + d * DAY;
    if (now < start) continue;
    const day = Math.floor((now - start) / DAY);
    if (unsubscribeOnDay != null && day >= unsubscribeOnDay) row.unsubscribed_at ??= new Date(now).toISOString();
    const a = nextGuideAction(row, now);
    if (!a) continue;
    if (a.kind === "skip") { row.step = a.email.step; log.push(`day ${day}: skip ${a.email.step}`); continue; }
    row.step = a.email.step; row.sent_at = new Date(now).toISOString();
    if (row.step === seq.GUIDE_LAST_STEP) row.done_at = row.sent_at;
    log.push(`day ${day}: send ${a.email.step}`);
  }
  return { log, row };
}

test("schedule is day 0, 2, 5, 9, 14, 21, 28 with 7 emails", () => {
  assert.deepEqual(GUIDE_EMAILS.map((e) => e.day), [0, 2, 5, 9, 14, 21, 28]);
  assert.deepEqual(GUIDE_EMAILS.map((e) => e.step), [1, 2, 3, 4, 5, 6, 7]);
});

test("day math: a sign-up on Jan 1, 2027 gets every email on its day", () => {
  const { log, row } = simulate("2027-01-01T13:00:00Z");
  assert.deepEqual(log, ["day 0: send 1", "day 2: send 2", "day 5: send 3", "day 9: send 4", "day 14: send 5", "day 21: send 6", "day 28: send 7"]);
  assert.ok(row.done_at);
});

test("nothing goes early: day 1 23h is too soon for email 2", () => {
  const start = t("2027-01-01T13:00:00Z");
  assert.equal(nextGuideAction({ started_at: new Date(start).toISOString(), step: 1, sent_at: new Date(start).toISOString() }, start + 2 * DAY - H), null);
  assert.equal(nextGuideAction({ started_at: new Date(start).toISOString(), step: 1, sent_at: new Date(start).toISOString() }, start + 2 * DAY)?.kind, "send");
});

test("January 31 rule: day 9 on Jan 31 still sends email 4", () => {
  const { log } = simulate("2027-01-22T12:00:00Z"); // day 9 = Jan 31 12:00 UTC, run at 15:30 UTC (10:30 ET)
  assert.ok(log.includes("day 9: send 4"), log.join(" | "));
});

test("January 31 rule: day 9 after Jan 31 skips email 4, email 5 still on day 14", () => {
  const { log } = simulate("2027-01-25T12:00:00Z"); // day 9 = Feb 3
  assert.ok(log.includes("day 9: skip 4"), log.join(" | "));
  assert.ok(!log.some((l) => l.endsWith("send 4")));
  assert.ok(log.includes("day 14: send 5"), log.join(" | "));
  assert.ok(log.includes("day 28: send 7"));
});

test("January 31 rule: a late cron after the deadline also skips, even if day 9 was before it", () => {
  const start = t("2027-01-20T12:00:00Z"); // day 9 = Jan 29
  assert.equal(day9Expired(start, t("2027-01-30T12:00:00Z")), false);
  assert.equal(day9Expired(start, t("2027-02-01T06:00:00Z")), true);
  const a = nextGuideAction({ started_at: new Date(start).toISOString(), step: 3, sent_at: "2027-01-25T15:30:00Z" }, t("2027-02-01T15:30:00Z"));
  assert.equal(a?.kind, "skip");
});

test("one email per run and a 20-hour gap when the cron catches up", () => {
  const start = t("2027-03-01T12:00:00Z");
  // Missed days: on day 6 at most email 2 goes (not 2 and 3 together).
  const a = nextGuideAction({ started_at: new Date(start).toISOString(), step: 1, sent_at: new Date(start).toISOString() }, start + 6 * DAY);
  assert.equal(a?.kind === "send" && a.email.step, 2);
  const b = nextGuideAction({ started_at: new Date(start).toISOString(), step: 2, sent_at: new Date(start + 6 * DAY).toISOString() }, start + 6 * DAY + 2 * H);
  assert.equal(b, null);
});

test("email 1 retry window: an unsent row older than 3 days never starts", () => {
  const start = t("2027-03-01T12:00:00Z");
  assert.equal(nextGuideAction({ started_at: new Date(start).toISOString(), step: 0, sent_at: null }, start + H)?.kind, "send");
  assert.equal(nextGuideAction({ started_at: new Date(start).toISOString(), step: 0, sent_at: null }, start + 4 * DAY), null);
});

test("unsubscribe stops the rest (pure rules)", () => {
  const { log, row } = simulate("2027-01-01T13:00:00Z", 40, 6);
  assert.deepEqual(log, ["day 0: send 1", "day 2: send 2", "day 5: send 3"]);
  assert.equal(guideEvergreenDue(row, t("2027-03-01T00:00:00Z")), false);
});

test("Evergreen: a day after email 7, once", () => {
  const sent = t("2027-02-01T15:30:00Z");
  const row = { started_at: "2027-01-04T00:00:00Z", step: 7, sent_at: new Date(sent).toISOString() };
  assert.equal(guideEvergreenDue(row, sent + 10 * H), false);
  assert.equal(guideEvergreenDue(row, sent + 21 * H), true);
  assert.equal(guideEvergreenDue({ ...row, evergreen_added_at: "2027-02-02T15:30:00Z" }, sent + 30 * H), false);
  assert.equal(guideEvergreenDue({ ...row, step: 6 }, sent + 30 * H), false);
});

test("popup routes: guest play pages yes; college, club, rankings and forms no", () => {
  for (const p of ["/", "/mgp", "/browse", "/mgp/browse", "/quick-posts", "/quick-posts/abc", "/guest-play/u12-team-raleigh", "/guest-play/posts/jamie-2014", "/guest-play/roundup/5", "/players/jamie", "/blog/guest-player-paperwork-checklist", "/browse/"])
    assert.ok(routes.isGuestGuidePath(p), p);
  for (const p of ["/best-fit", "/ecnl/girls/ncfc", "/hbcu-soccer/howard", "/blog/ecnl-girls-clubs-list-rankings-2026-27", "/clubs", "/youth-tournaments/dallas-cup", "/guest-play/posts/new", "/quick-posts/new", "/quick-posts/1/edit", "/guest-play/team", "/guest-play/admin", "/dashboard", "/players/highlights", "/college-coach-email", "/rankings", "/mls-next/x", "/girls-academy/x", "/canada-college-soccer/x"])
    assert.ok(!routes.isGuestGuidePath(p), p);
});

// ---- the real store path with an in-memory database and a capturing sender --------------------------------
type Lead = Record<string, unknown> & { id: string; email: string; sequence: string; step: number };
function fakeDb() {
  const leads: Lead[] = [];
  const events: unknown[][] = [];
  const now = () => new Date().toISOString();
  const sql = async (strings: TemplateStringsArray, ...v: unknown[]) => {
    const q = strings.join("?").replace(/\s+/g, " ").trim();
    if (/^(CREATE|ALTER)/.test(q)) return [];
    if (q.startsWith("INSERT INTO mgp_guide_leads")) {
      const [id, email, first_name, sequence, source, page] = v as string[];
      if (leads.some((l) => l.email === email && l.sequence === sequence)) return [];
      const row: Lead = { id, email, first_name, sequence, source, page, started_at: now(), step: 0, sent_at: null, skipped_steps: null, unsubscribed_at: null, stopped_at: null, done_at: null, evergreen_added_at: null, evergreen_status: null };
      leads.push(row);
      return [{ ...row }];
    }
    if (q.startsWith("INSERT INTO mgp_popup_events")) { events.push(v); return []; }
    if (q.startsWith("SELECT 1 FROM best_fit_requests")) return [];
    if (q.startsWith("UPDATE mgp_guide_leads SET step = ?, sent_at = NOW()")) {
      const [step, last, , id, from] = v as [number, boolean, boolean, string, number];
      const l = leads.find((x) => x.id === id && x.step === from && !x.unsubscribed_at && !x.stopped_at);
      if (!l) return [];
      Object.assign(l, { step, sent_at: now() }, last ? { done_at: now(), evergreen_status: "evergreen_pending" } : {});
      return [{ id }];
    }
    if (q.startsWith("UPDATE mgp_guide_leads SET step = ?, sent_at = ?")) { // release
      const [from, prev, id, step] = v as [number, string | null, string, number];
      const l = leads.find((x) => x.id === id && x.step === step);
      if (l) Object.assign(l, { step: from, sent_at: prev, done_at: null });
      return [];
    }
    if (q.startsWith("UPDATE mgp_guide_leads SET step = ?, skipped_steps")) {
      const [step, , , id, from] = v as [number, string, string, string, number];
      const l = leads.find((x) => x.id === id && x.step === from);
      if (!l) return [];
      Object.assign(l, { step, skipped_steps: l.skipped_steps ? `${l.skipped_steps},${step}` : String(step) });
      return [{ id }];
    }
    if (q.startsWith("UPDATE mgp_guide_leads SET unsubscribed_at")) {
      const l = leads.find((x) => x.id === v[0]); if (l) l.unsubscribed_at ??= now(); return [];
    }
    if (q.startsWith("UPDATE mgp_guide_leads SET stopped_at")) {
      const l = leads.find((x) => x.id === v[0]); if (l) l.stopped_at ??= now(); return [];
    }
    throw new Error(`fake db: unhandled query: ${q.slice(0, 80)}`);
  };
  return { sql, leads, events };
}

test("no duplicate enrollments; email 1 goes at once with Neil BCC'd on email 1 only", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const sent: store.GuideMail[] = [];
  const sender: store.GuideSender = async (m) => { sent.push(m); };
  const a = await store.enrollGuideLead({ email: "Parent@Example.com ", first: "Jamie Lee", page: "/browse", source: "guide-top10-popup", ipHash: "x" }, sender);
  const b = await store.enrollGuideLead({ email: "parent@example.com", first: "Jamie", page: "/", source: "guide-top10-card", ipHash: "x" }, sender);
  assert.equal(a, "new");
  assert.equal(b, "existing");
  assert.equal(db.leads.length, 1);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "parent@example.com");
  // Neil's BCC is added at send time by daily-bcc (first send of each step per day), keyed by step.
  assert.equal(sent[0].bcc, undefined);
  assert.equal(sent[0].key, "mgp-guide:1");
  assert.equal(sent[0].subject, "Your free guide is here");
  assert.match(sent[0].from, /^MyGuestPlayers <notifications@soccer-near-me\.com>$/);
  assert.match(sent[0].html, /Hi Jamie,/);
  const lead = db.leads[0] as unknown as store.GuideLead;
  assert.equal(lead.step, 1);
  await store.sendGuideStep({ ...lead }, 2, 7, sender);
  assert.equal(sent[1].key, "mgp-guide:2");
  store.__setGuideSqlForTests(null);
});

test("a failed email 1 is released for the cron to retry", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const r = await store.enrollGuideLead({ email: "x@example.com", first: "", page: null, source: "guide-top10-popup", ipHash: "x" }, async () => { throw new Error("resend down"); });
  assert.equal(r, "new");
  assert.equal(db.leads[0].step, 0);
  assert.equal(nextGuideAction(db.leads[0] as never, Date.now())?.kind, "send");
  store.__setGuideSqlForTests(null);
});

test("unsubscribe (store): the next send is refused", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const sent: store.GuideMail[] = [];
  await store.enrollGuideLead({ email: "u@example.com", first: "Sam", page: null, source: "guide-top10-popup", ipHash: "x" }, async (m) => { sent.push(m); });
  const id = db.leads[0].id;
  assert.match(sent[0].html, new RegExp(`/api/mgp-guide/unsubscribe\\?t=`));
  await store.unsubscribeGuideLead(id);
  const res = await store.sendGuideStep({ ...(db.leads[0] as unknown as store.GuideLead) }, 2, 7, async (m) => { sent.push(m); });
  assert.equal(res, "skipped");
  assert.equal(sent.length, 1);
  assert.equal(nextGuideAction(db.leads[0] as never, Date.now() + 3 * DAY), null);
  store.__setGuideSqlForTests(null);
});

test("all 7 emails render through the real path: no leftover tags, CDN images, footer, name fallback", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const out = process.env.GUIDE_SAMPLES_DIR;
  const mails: store.GuideMail[] = [];
  const sender: store.GuideSender = async (m) => { mails.push(m); };
  await store.enrollGuideLead({ email: "sample-parent@example.com", first: "Jamie", page: "/browse", source: "guide-top10-popup", ipHash: "x" }, sender);
  for (let step = 2; step <= 7; step++) {
    const lead = db.leads[0] as unknown as store.GuideLead;
    assert.equal(await store.sendGuideStep({ ...lead }, step, 7, sender), "sent");
  }
  assert.equal(mails.length, 7);
  assert.ok(db.leads[0].done_at, "done after email 7");
  assert.equal(db.leads[0].evergreen_status, "evergreen_pending");
  mails.forEach((m, i) => {
    const e = GUIDE_EMAILS[i];
    assert.equal(m.subject, e.subject);
    assert.ok(!/\{first|\{\{|images\//.test(m.html), `leftover in email ${i + 1}`);
    assert.match(m.html, /Hi Jamie,/);
    assert.ok(m.html.includes(e.url), `button link in email ${i + 1}`);
    assert.ok(m.html.includes(e.preheader.replace(/'/g, "'")) || m.html.includes(e.preheader), `preheader in email ${i + 1}`);
    const imgs = [...m.html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((x) => x[1]);
    assert.equal(imgs.length, 1); // header image only: no logo at the top (Neil 2026-12-25)
    assert.ok(!imgs.some((s) => s.endsWith("/mgp.png")), "no top logo");
    for (const src of imgs) assert.match(src, /^https:\/\/d2vm0l3c6tu9qp\.cloudfront\.net\/email\/mgp-guestplay-guide\/.+\.(jpg|png)$/);
    assert.match(m.html, /Unsubscribe<\/a>/);
  });
  // No name: "Hi there," (emails 1-6 used {first}, email 7 {first_name}).
  const noName = store.buildGuideMail({ id: "n", email: "n@example.com", first_name: "" }, 7);
  assert.match(noName.html, /Hi there,/);
  const escaped = store.buildGuideMail({ id: "n", email: "n@example.com", first_name: "<b>Al" }, 1);
  assert.ok(!escaped.html.includes("<b>Al"));
  if (out) {
    mkdirSync(out, { recursive: true });
    mails.forEach((m, i) => writeFileSync(join(out, `${String(i + 1).padStart(2, "0")}-day-${String(GUIDE_EMAILS[i].day).padStart(2, "0")}.html`), m.html));
    writeFileSync(join(out, "00-index.html"), `<!doctype html><meta charset="utf-8"><title>MGP guide emails</title><body style="font:16px Arial;padding:20px"><h1>MyGuestPlayers guide emails (samples, not sent)</h1><ol>${mails.map((m, i) => `<li>Day ${GUIDE_EMAILS[i].day}: <a href="${String(i + 1).padStart(2, "0")}-day-${String(GUIDE_EMAILS[i].day).padStart(2, "0")}.html">${m.subject}</a></li>`).join("")}</ol><p>From: ${m0(mails)}</p>`);
  }
  store.__setGuideSqlForTests(null);
});
const m0 = (m: store.GuideMail[]) => m[0].from.replace(/</g, "&lt;");
