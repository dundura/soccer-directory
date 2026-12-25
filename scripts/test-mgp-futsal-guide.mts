// Unit checks for the "Top Youth Futsal Clubs in the U.S." guide (src/lib/mgp-guide/futsal + the shared store): day
// math, popup pages (futsal pages only, never with another ebook), no duplicate enrollments, the other-series rule,
// unsubscribe, the Evergreen timing, the 16:00 UTC cron, and every email rendering through the real path (database and
// Resend stubbed in memory; nothing is sent).
//   npx tsx --test scripts/test-mgp-futsal-guide.mts
//   FUTSAL_GUIDE_SAMPLES_DIR="C:/.../Futsal emails" npx tsx --test scripts/test-mgp-futsal-guide.mts   (also writes the emails)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

process.env.BEST_FIT_SECRET ||= "test-secret-not-real";
process.env.DATABASE_URL ||= "postgresql://stub:stub@stub.invalid/stub";

const seq = await import("../src/lib/mgp-guide/sequence");
const futsal = await import("../src/lib/mgp-guide/futsal/sequence");
const guides = await import("../src/lib/mgp-guide/guides");
const store = await import("../src/lib/mgp-guide/store");
const routes = await import("../src/lib/mgp-guide/routes");
const { FUTSAL_GUIDE } = guides;
const { FUTSAL_GUIDE_EMAILS } = futsal;

const DAY = 86400_000;
const H = 3600_000;
const t = (iso: string) => Date.parse(iso);

function simulate(startIso: string, days = 30) {
  const row: { started_at: string; step: number; sent_at: string | null; done_at: string | null } = { started_at: startIso, step: 1, sent_at: startIso, done_at: null };
  const log: string[] = ["day 0: send 1"];
  const start = t(startIso);
  const firstRun = new Date(start); firstRun.setUTCHours(16, 0, 0, 0);
  for (let d = 0; d <= days; d++) {
    const now = firstRun.getTime() + d * DAY;
    if (now < start) continue;
    const a = seq.nextGuideAction(row, now, FUTSAL_GUIDE);
    if (!a) continue;
    assert.equal(a.kind, "send");
    row.step = a.email.step; row.sent_at = new Date(now).toISOString();
    if (row.step === FUTSAL_GUIDE.lastStep) row.done_at = row.sent_at;
    log.push(`day ${Math.floor((now - start) / DAY)}: send ${a.email.step}`);
  }
  return { log, row };
}

test("schedule: 6 emails on day 0, 2, 5, 9, 14, 21; last step 6; its own sequence, ids and BCC keys", () => {
  assert.deepEqual(FUTSAL_GUIDE_EMAILS.map((e) => e.day), [0, 2, 5, 9, 14, 21]);
  assert.equal(FUTSAL_GUIDE.lastStep, 6);
  assert.equal(FUTSAL_GUIDE.sequence, "futsal-clubs-2027");
  const others = guides.GUIDES.filter((g) => g !== FUTSAL_GUIDE);
  for (const g of others) {
    assert.notEqual(FUTSAL_GUIDE.sequence, g.sequence);
    assert.notEqual(FUTSAL_GUIDE.bccKeyPrefix, g.bccKeyPrefix);
    assert.notEqual(FUTSAL_GUIDE.popups.popup, g.popups.popup);
    assert.notEqual(FUTSAL_GUIDE.popups.card, g.popups.card);
    assert.notEqual(FUTSAL_GUIDE.leadSource, g.leadSource);
  }
  assert.ok(guides.GUIDE_POPUP_IDS.has("guide-futsal-popup") && guides.GUIDE_POPUP_IDS.has("guide-futsal-card"));
  assert.equal(guides.guideById("futsal-clubs"), FUTSAL_GUIDE);
  assert.ok(FUTSAL_GUIDE.dedupeOtherSequences);
});

test("cron: /api/cron/mgp-futsal-guide-sequence daily at 16:00 UTC in vercel.json", () => {
  const crons = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf8")).crons as { path: string; schedule: string }[];
  assert.deepEqual(crons.filter((c) => c.path === "/api/cron/mgp-futsal-guide-sequence"), [{ path: "/api/cron/mgp-futsal-guide-sequence", schedule: "0 16 * * *" }]);
});

test("day math: every email on its day", () => {
  const { log, row } = simulate("2027-01-25T12:00:00Z");
  assert.deepEqual(log, ["day 0: send 1", "day 2: send 2", "day 5: send 3", "day 9: send 4", "day 14: send 5", "day 21: send 6"]);
  assert.ok(row.done_at);
});

test("Evergreen: a day after email 6, once; not after email 5", () => {
  const sent = t("2027-02-01T16:00:00Z");
  const row = { started_at: "2027-01-11T00:00:00Z", step: 6, sent_at: new Date(sent).toISOString() };
  assert.equal(seq.guideEvergreenDue(row, sent + 10 * H, FUTSAL_GUIDE), false);
  assert.equal(seq.guideEvergreenDue(row, sent + 21 * H, FUTSAL_GUIDE), true);
  assert.equal(seq.guideEvergreenDue({ ...row, step: 5 }, sent + 30 * H, FUTSAL_GUIDE), false);
  assert.equal(seq.guideEvergreenDue({ ...row, evergreen_added_at: new Date(sent).toISOString() }, sent + 30 * H, FUTSAL_GUIDE), false);
});

test("popup pages: futsal pages yes; nothing else; no page matches two ebooks", () => {
  for (const p of ["/futsal", "/futsal/", "/futsal/raleigh-futsal-u12", "/mgp/futsal"])
    assert.ok(routes.isFutsalGuidePath(p), p);
  for (const p of ["/", "/api/futsal", "/api/futsal/x", "/futsal/x/edit", "/futsal-teams", "/clubs", "/clubs/x", "/top-soccer-clubs", "/teams", "/rankings", "/browse", "/best-fit", "/blog/futsal"])
    assert.ok(!routes.isFutsalGuidePath(p), p);
  const all = ["/", "/browse", "/quick-posts/a", "/guest-play/x", "/players/x", "/clubs", "/clubs/x", "/top-soccer-clubs",
    "/blog/guest-player-paperwork-checklist", "/futsal", "/futsal/x", "/futsal/clubs", "/clubs/futsal"];
  const checks = [routes.isGuestGuidePath, routes.isClubGuidePath, routes.isFutsalGuidePath];
  for (const p of all) {
    const n = checks.filter((f) => f(p)).length;
    assert.ok(n <= 1, `two ebook popups on ${p}`);
    assert.equal(routes.isEbookPopupPath(p), n === 1, p);
  }
  // Best fit's auto-popup is skipped on the futsal pages.
  assert.ok(routes.isEbookPopupPath("/futsal"));
});

// ---- the real store path with an in-memory database and a capturing sender --------------------------------
type Lead = Record<string, unknown> & { id: string; email: string; sequence: string; step: number };
function fakeDb(opts: { otherActive?: boolean } = {}) {
  const leads: Lead[] = [];
  const now = () => new Date().toISOString();
  const sql = async (strings: TemplateStringsArray, ...v: unknown[]) => {
    const q = strings.join("?").replace(/\s+/g, " ").trim();
    if (/^(CREATE|ALTER)/.test(q)) return [];
    if (q.startsWith("INSERT INTO mgp_guide_leads")) {
      const [id, email, first_name, sequence, source, page, , state] = v as string[];
      if (leads.some((l) => l.email === email && l.sequence === sequence)) return [];
      const row: Lead = { id, email, first_name, sequence, source, page, state, started_at: now(), step: 0, sent_at: null, skipped_steps: null, unsubscribed_at: null, stopped_at: null, done_at: null, evergreen_added_at: null, evergreen_status: null };
      leads.push(row);
      return [{ ...row }];
    }
    if (q.startsWith("INSERT INTO mgp_popup_events")) return [];
    if (q.startsWith("SELECT 1 FROM mgp_guide_leads WHERE email")) return opts.otherActive ? [{ "?column?": 1 }] : [];
    if (q.startsWith("SELECT 1 FROM best_fit_requests")) return [];
    if (q.startsWith("UPDATE mgp_guide_leads SET step = ?, sent_at = NOW()")) {
      const [step, last, , id, from] = v as [number, boolean, boolean, string, number];
      const l = leads.find((x) => x.id === id && x.step === from && !x.unsubscribed_at && !x.stopped_at);
      if (!l) return [];
      Object.assign(l, { step, sent_at: now() }, last ? { done_at: now(), evergreen_status: "evergreen_pending" } : {});
      return [{ id }];
    }
    if (q.startsWith("UPDATE mgp_guide_leads SET step = ?, sent_at = ?")) {
      const [from, prev, id, step] = v as [number, string | null, string, number];
      const l = leads.find((x) => x.id === id && x.step === step);
      if (l) Object.assign(l, { step: from, sent_at: prev, done_at: null });
      return [];
    }
    if (q.startsWith("UPDATE mgp_guide_leads SET evergreen_status = ?")) {
      const l = leads.find((x) => x.id === v[1]); if (l) l.evergreen_status = v[0]; return [];
    }
    if (q.startsWith("UPDATE mgp_guide_leads SET unsubscribed_at")) {
      const l = leads.find((x) => x.id === v[0]); if (!l) return []; l.unsubscribed_at ??= now(); return [{ sequence: l.sequence }];
    }
    if (q.startsWith("UPDATE mgp_guide_leads SET stopped_at")) {
      const l = leads.find((x) => x.id === v[0]); if (l) l.stopped_at ??= now(); return [];
    }
    throw new Error(`fake db: unhandled query: ${q.slice(0, 80)}`);
  };
  return { sql, leads };
}

const enroll = (email: string, sender: store.GuideSender, first = "Jamie Lee") =>
  store.enrollGuideLead({ email, first, page: "/futsal", source: "guide-futsal-popup", ipHash: "x" }, sender, FUTSAL_GUIDE);

test("no duplicate enrollments; email 1 at once from Neil Crawford, daily-BCC keys per step; other guides are separate", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const sent: store.GuideMail[] = [];
  const sender: store.GuideSender = async (m) => { sent.push(m); };
  assert.equal(await enroll("Parent@Example.com ", sender), "new");
  assert.equal(await enroll("parent@example.com", sender), "existing");
  assert.equal(db.leads.length, 1);
  assert.equal(db.leads[0].sequence, "futsal-clubs-2027");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].subject, "Your guide: Top youth futsal clubs in the U.S.");
  assert.equal(sent[0].from, "Neil Crawford <notifications@soccer-near-me.com>");
  assert.equal(sent[0].replyTo, "neil@anytime-soccer.com");
  assert.equal(sent[0].bcc, undefined);
  assert.equal(sent[0].key, "mgp-futsal-guide:1");
  assert.match(sent[0].html, /Hi Jamie,/);
  assert.ok(sent[0].html.includes(futsal.FUTSAL_GUIDE_PDF_URL));
  const lead = db.leads[0] as unknown as store.GuideLead;
  assert.equal(await store.sendGuideStep({ ...lead }, 2, 6, sender), "sent", "picks the futsal guide from the row's sequence");
  assert.equal(sent[1].subject, "495 touches in one game");
  assert.equal(sent[1].key, "mgp-futsal-guide:2");
  // Same address can still take the club guide (its own sequence).
  assert.equal(await store.enrollGuideLead({ email: "parent@example.com", first: "Jamie", page: "/clubs", source: "guide-clubs-popup", ipHash: "x", state: null }, sender, guides.CLUB_GUIDE), "new");
  assert.equal(sent[2].key, "mgp-club-guide:1");
  store.__setGuideSqlForTests(null);
});

test("already in another series: email 1 (the PDF) only, then stopped", async () => {
  const db = fakeDb({ otherActive: true });
  store.__setGuideSqlForTests(db.sql);
  const sent: store.GuideMail[] = [];
  assert.equal(await enroll("busy@example.com", async (m) => { sent.push(m); }), "new");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].key, "mgp-futsal-guide:1");
  assert.equal(db.leads[0].evergreen_status, "in_other_sequence");
  assert.ok(db.leads[0].stopped_at, "stopped after email 1");
  assert.equal(seq.nextGuideAction(db.leads[0] as never, Date.now() + 3 * DAY, FUTSAL_GUIDE), null);
  store.__setGuideSqlForTests(null);
});

test("unsubscribe: futsal message, next send refused", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const sent: store.GuideMail[] = [];
  await enroll("u@example.com", async (m) => { sent.push(m); });
  assert.match(sent[0].html, /\/api\/mgp-guide\/unsubscribe\?t=/);
  const def = await store.unsubscribeGuideLead(db.leads[0].id);
  assert.equal(def?.id, "futsal-clubs");
  assert.match(def!.unsubscribedMessage, /futsal guide emails/);
  assert.equal(await store.sendGuideStep({ ...(db.leads[0] as unknown as store.GuideLead) }, 2, 6, async (m) => { sent.push(m); }), "skipped");
  assert.equal(sent.length, 1);
  store.__setGuideSqlForTests(null);
});

test("all 6 emails render through the real path, with footer, address and copy rules", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const mails: store.GuideMail[] = [];
  const sender: store.GuideSender = async (m) => { mails.push(m); };
  await enroll("sample-parent@example.com", sender, "Neil");
  for (let step = 2; step <= 6; step++) assert.equal(await store.sendGuideStep({ ...(db.leads[0] as unknown as store.GuideLead) }, step, 6, sender), "sent");
  assert.equal(mails.length, 6);
  assert.ok(db.leads[0].done_at, "done after email 6");
  assert.equal(db.leads[0].evergreen_status, "evergreen_pending");
  const headlines = ["Your futsal guide is ready.", "More touches. Faster choices.", "Small clubs win too.", "Find a futsal team close to home.", "Make futsal work with outdoor soccer.", "Quick feet, between practices."];
  mails.forEach((m, i) => {
    const e = FUTSAL_GUIDE_EMAILS[i];
    assert.equal(m.subject, e.subject);
    assert.equal(m.key, `mgp-futsal-guide:${i + 1}`);
    assert.ok(!/\{first|\{\{|images\//.test(m.html), `leftover in email ${i + 1}`);
    assert.match(m.html, /Hi Neil,/);
    assert.ok(m.html.includes(`href="${e.url}"`), `button link in email ${i + 1}`);
    assert.ok(m.html.includes(e.preheader.replace(/'/g, "&#39;")) || m.html.includes(e.preheader), `preheader in email ${i + 1}`);
    const imgs = [...m.html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((x) => x[1]);
    assert.equal(imgs.length, 1); // header image only: no logo at the top (Neil 2026-12-25)
    assert.ok(!imgs.some((s) => s.endsWith("/mgp.png")), "no top logo");
    for (const src of imgs) assert.match(src, /^https:\/\/d2vm0l3c6tu9qp\.cloudfront\.net\/email\/mgp-futsal-guide\/0[1-6]-day-\d\d\.jpg$/);
    assert.ok(m.html.includes(`alt="${headlines[i]}"`), `headline ${i + 1}`);
    assert.ok(headlines[i].endsWith("."), "headings end with a period");
    assert.ok(!/Neil Crawford/.test(m.html), "no sign-off (Neil 2026-12-25: the emails already come from him)");
    assert.match(m.html, /<h1 class="heading"[^>]*>[^<]+\.<\/h1>/); // benefit headline under the header image
    assert.match(m.html, /Unsubscribe<\/a>/);
    assert.match(m.html, /1111 Brookhill Way, Cary, NC 27519/);
    assert.ok(!/fun games|\b\d{1,3},\d{3}\b|\bNPL\b|non-pro/i.test(m.html), `copy rule in email ${i + 1}`);
  });
  assert.match(mails[5].html, /Try it free for 7 days\./);
  const noName = store.buildGuideMail({ id: "n", email: "n@example.com", first_name: "" }, 6, FUTSAL_GUIDE);
  assert.match(noName.html, /Hi there,/);
  const escaped = store.buildGuideMail({ id: "n", email: "n@example.com", first_name: "<b>Al" }, 1, FUTSAL_GUIDE);
  assert.ok(!escaped.html.includes("<b>Al"));

  const out = process.env.FUTSAL_GUIDE_SAMPLES_DIR;
  if (out) {
    mkdirSync(out, { recursive: true });
    const name = (i: number) => `${String(i + 1).padStart(2, "0")}-day-${String(FUTSAL_GUIDE_EMAILS[i].day).padStart(2, "0")}.html`;
    mails.forEach((m, i) => writeFileSync(join(out, name(i)), m.html));
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    writeFileSync(join(out, "index.html"), `<!doctype html><meta charset="utf-8"><title>Futsal guide emails</title><body style="font:16px/1.5 Arial;padding:20px;color:#0f3154"><h1>Top Youth Futsal Clubs in the U.S.: the 6 emails (samples, not sent).</h1><p>From: ${esc(mails[0].from)} · Reply-to: ${esc(mails[0].replyTo)} · Sample parent: Neil.</p><ol>${mails.map((m, i) => `<li>Day ${FUTSAL_GUIDE_EMAILS[i].day}: <a href="${name(i)}">${esc(m.subject)}</a></li>`).join("")}</ol><p>Neil is BCC'd on the first send of each email per day (daily-bcc keys mgp-futsal-guide:1 to 6).</p><p>After email 6 the parent joins the Evergreen newsletter a day later. Daily cron 16:00 UTC.</p>`);
  }
  store.__setGuideSqlForTests(null);
});
