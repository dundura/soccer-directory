// Unit checks for the "Find Your Club" guide (src/lib/mgp-guide/club + the shared store): day math, popup pages (club
// pages only, never with the guest guide), no duplicate enrollments, the other-series rule, state links in email 3,
// unsubscribe, the Evergreen timing, and every email rendering through the real path (database and Resend stubbed in
// memory; nothing is sent).
//   npx tsx --test scripts/test-mgp-club-guide.mts
//   CLUB_GUIDE_SAMPLES_DIR="C:/.../Find Your Club emails" npx tsx --test scripts/test-mgp-club-guide.mts   (also writes the emails)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

process.env.BEST_FIT_SECRET ||= "test-secret-not-real";
process.env.DATABASE_URL ||= "postgresql://stub:stub@stub.invalid/stub";

const seq = await import("../src/lib/mgp-guide/sequence");
const club = await import("../src/lib/mgp-guide/club/sequence");
const guides = await import("../src/lib/mgp-guide/guides");
const store = await import("../src/lib/mgp-guide/store");
const routes = await import("../src/lib/mgp-guide/routes");
const { CLUB_GUIDE } = guides;
const { CLUB_GUIDE_EMAILS } = club;

const DAY = 86400_000;
const H = 3600_000;
const t = (iso: string) => Date.parse(iso);

function simulate(startIso: string, days = 30) {
  const row: { started_at: string; step: number; sent_at: string | null; done_at: string | null } = { started_at: startIso, step: 1, sent_at: startIso, done_at: null };
  const log: string[] = ["day 0: send 1"];
  const start = t(startIso);
  const firstRun = new Date(start); firstRun.setUTCHours(15, 45, 0, 0);
  for (let d = 0; d <= days; d++) {
    const now = firstRun.getTime() + d * DAY;
    if (now < start) continue;
    const a = seq.nextGuideAction(row, now, CLUB_GUIDE);
    if (!a) continue;
    assert.equal(a.kind, "send");
    row.step = a.email.step; row.sent_at = new Date(now).toISOString();
    if (row.step === CLUB_GUIDE.lastStep) row.done_at = row.sent_at;
    log.push(`day ${Math.floor((now - start) / DAY)}: send ${a.email.step}`);
  }
  return { log, row };
}

test("schedule: 6 emails on day 0, 2, 5, 9, 14, 21; last step 6; its own sequence", () => {
  assert.deepEqual(CLUB_GUIDE_EMAILS.map((e) => e.day), [0, 2, 5, 9, 14, 21]);
  assert.equal(CLUB_GUIDE.lastStep, 6);
  assert.equal(CLUB_GUIDE.sequence, "find-your-club-2027");
  assert.notEqual(CLUB_GUIDE.sequence, guides.GUEST_GUIDE.sequence);
});

test("day math: every email on its day (no January 31 skip in this guide)", () => {
  const { log, row } = simulate("2027-01-25T12:00:00Z");
  assert.deepEqual(log, ["day 0: send 1", "day 2: send 2", "day 5: send 3", "day 9: send 4", "day 14: send 5", "day 21: send 6"]);
  assert.ok(row.done_at);
});

test("Evergreen: a day after email 6, once; not after email 5", () => {
  const sent = t("2027-02-01T15:45:00Z");
  const row = { started_at: "2027-01-11T00:00:00Z", step: 6, sent_at: new Date(sent).toISOString() };
  assert.equal(seq.guideEvergreenDue(row, sent + 10 * H, CLUB_GUIDE), false);
  assert.equal(seq.guideEvergreenDue(row, sent + 21 * H, CLUB_GUIDE), true);
  assert.equal(seq.guideEvergreenDue({ ...row, step: 5 }, sent + 30 * H, CLUB_GUIDE), false);
  // The guest guide's default (7 emails) is unchanged.
  assert.equal(seq.guideEvergreenDue(row, sent + 30 * H), false);
});

test("popup pages: club pages yes; team, rankings, ranked-club profiles, college and guest play no; never both guides", () => {
  for (const p of ["/clubs", "/mgp/clubs", "/clubs/", "/clubs/ncfc-youth", "/top-soccer-clubs", "/mgp/top-soccer-clubs"])
    assert.ok(routes.isClubGuidePath(p), p);
  for (const p of ["/", "/browse", "/teams", "/teams/x", "/npl/x", "/rankings", "/rankings/boys/u13", "/ecnl/girls/ncfc", "/girls-academy/x", "/mls-next/x", "/clubs-and-teams", "/clubs/x/edit", "/hbcu-soccer/howard", "/best-fit", "/guest-play/u12-team", "/youth-soccer-clubs/north-carolina"])
    assert.ok(!routes.isClubGuidePath(p), p);
  const all = ["/", "/browse", "/quick-posts/a", "/guest-play/x", "/players/x", "/clubs", "/clubs/x", "/top-soccer-clubs", "/blog/guest-player-paperwork-checklist"];
  all.push("/futsal", "/futsal/x", "/clubs/futsal");
  const checks = [routes.isGuestGuidePath, routes.isClubGuidePath, routes.isFutsalGuidePath];
  for (const p of all) assert.ok(checks.filter((f) => f(p)).length <= 1, `two ebook popups on ${p}`);
  for (const p of all) assert.equal(routes.isEbookPopupPath(p), checks.some((f) => f(p)));
  assert.ok(routes.clubGuideScrollOnly("/top-soccer-clubs"));
  assert.ok(!routes.clubGuideScrollOnly("/clubs"));
});

test("state from the popup: only a real state's slug is kept", () => {
  const names = ["North Carolina", "New York", "District of Columbia"];
  assert.equal(club.cleanStateSlug("north-carolina", names), "north-carolina");
  assert.equal(club.cleanStateSlug(" New-York ", names), "new-york");
  assert.equal(club.cleanStateSlug("district-of-columbia", names), "district-of-columbia");
  assert.equal(club.cleanStateSlug("narnia", names), null);
  assert.equal(club.cleanStateSlug("north-carolina\"><b>", names), null);
  assert.equal(club.cleanStateSlug(42, names), null);
  assert.equal(club.clubStateSlug("North Carolina"), "north-carolina");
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

const enroll = (email: string, state: string | null, sender: store.GuideSender) =>
  store.enrollGuideLead({ email, first: "Jamie Lee", page: "/clubs", source: "guide-clubs-popup", ipHash: "x", state }, sender, CLUB_GUIDE);

test("no duplicate enrollments; email 1 at once from Neil Crawford, daily-BCC keys per step; the guest guide is separate", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const sent: store.GuideMail[] = [];
  const sender: store.GuideSender = async (m) => { sent.push(m); };
  assert.equal(await enroll("Parent@Example.com ", "north-carolina", sender), "new");
  assert.equal(await enroll("parent@example.com", null, sender), "existing");
  assert.equal(db.leads.length, 1);
  assert.equal(db.leads[0].sequence, "find-your-club-2027");
  assert.equal(db.leads[0].state, "north-carolina");
  assert.equal(sent.length, 1);
  // A state was picked: email 1 names it and sends its own PDF.
  assert.equal(sent[0].subject, "Your North Carolina soccer club guide");
  assert.equal(sent[0].from, "Neil Crawford <notifications@soccer-near-me.com>");
  assert.equal(sent[0].replyTo, "neil@anytime-soccer.com");
  // Neil's BCC is added at send time by daily-bcc (first send of each step per day), keyed by step.
  assert.equal(sent[0].bcc, undefined);
  assert.equal(sent[0].key, "mgp-club-guide:1");
  assert.match(sent[0].html, /Hi Jamie,/);
  // Email 1's Download button is the signed confirm link; it unlocks the wall, then opens the state PDF.
  assert.ok(/href="[^"]*\/api\/mgp-guide\/confirm\?t=/.test(sent[0].html), "Download button is the confirm link");
  assert.ok(!sent[0].html.includes(club.CLUB_GUIDE_PDF_URL));
  const lead = db.leads[0] as unknown as store.GuideLead;
  assert.equal(await store.sendGuideStep({ ...lead }, 2, 6, sender), "sent", "picks the club guide from the row's sequence");
  assert.equal(sent[1].subject, "Start with three clubs, not thirty");
  assert.equal(sent[1].key, "mgp-club-guide:2");
  // Same address can still take the guest play guide (its own sequence).
  assert.equal(await store.enrollGuideLead({ email: "parent@example.com", first: "Jamie", page: "/", source: "guide-top10-popup", ipHash: "x" }, sender), "new");
  assert.equal(sent[2].subject, "Your free guide is here");
  assert.match(sent[2].from, /^MyGuestPlayers </);
  assert.equal(sent[2].key, "mgp-guide:1");
  store.__setGuideSqlForTests(null);
});

test("already in another series: email 1 (the PDF) only, then stopped", async () => {
  const db = fakeDb({ otherActive: true });
  store.__setGuideSqlForTests(db.sql);
  const sent: store.GuideMail[] = [];
  assert.equal(await enroll("busy@example.com", null, async (m) => { sent.push(m); }), "new");
  assert.equal(sent.length, 1);
  assert.equal(db.leads[0].evergreen_status, "in_other_sequence");
  assert.ok(db.leads[0].stopped_at, "stopped after email 1");
  assert.equal(seq.nextGuideAction(db.leads[0] as never, Date.now() + 3 * DAY, CLUB_GUIDE), null);
  store.__setGuideSqlForTests(null);
});

test("already in another series and email 1 failed: the retry still goes, then it stops", async () => {
  const db = fakeDb({ otherActive: true });
  store.__setGuideSqlForTests(db.sql);
  await enroll("busy2@example.com", null, async () => { throw new Error("resend down"); });
  assert.equal(db.leads[0].step, 0);
  assert.ok(!db.leads[0].stopped_at);
  const a = seq.nextGuideAction(db.leads[0] as never, Date.now(), CLUB_GUIDE);
  assert.equal(a?.kind === "send" && a.email.step, 1);
  const sent: store.GuideMail[] = [];
  assert.equal(await store.sendGuideStep({ ...(db.leads[0] as unknown as store.GuideLead) }, 1, 6, async (m) => { sent.push(m); }), "sent");
  assert.ok(db.leads[0].stopped_at);
  store.__setGuideSqlForTests(null);
});

test("unsubscribe: club message, next send refused", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const sent: store.GuideMail[] = [];
  await enroll("u@example.com", null, async (m) => { sent.push(m); });
  assert.match(sent[0].html, /\/api\/mgp-guide\/unsubscribe\?t=/);
  const def = await store.unsubscribeGuideLead(db.leads[0].id);
  assert.equal(def?.id, "find-your-club");
  assert.match(def!.unsubscribedMessage, /club guide emails/);
  assert.equal(await store.sendGuideStep({ ...(db.leads[0] as unknown as store.GuideLead) }, 2, 6, async (m) => { sent.push(m); }), "skipped");
  assert.equal(sent.length, 1);
  store.__setGuideSqlForTests(null);
});

test("all 6 emails render through the real path; email 3 links to the state or says Find your state", async () => {
  const db = fakeDb();
  store.__setGuideSqlForTests(db.sql);
  const mails: store.GuideMail[] = [];
  const sender: store.GuideSender = async (m) => { mails.push(m); };
  await enroll("sample-parent@example.com", "north-carolina", sender);
  for (let step = 2; step <= 6; step++) assert.equal(await store.sendGuideStep({ ...(db.leads[0] as unknown as store.GuideLead) }, step, 6, sender), "sent");
  assert.equal(mails.length, 6);
  assert.ok(db.leads[0].done_at, "done after email 6");
  assert.equal(db.leads[0].evergreen_status, "evergreen_pending");
  mails.forEach((m, i) => {
    const e = i === 0 ? { ...CLUB_GUIDE_EMAILS[0], subject: "Your North Carolina soccer club guide", url: "https://myguestplayers.com/guides/find-your-club/north-carolina.pdf" } : CLUB_GUIDE_EMAILS[i];
    assert.equal(m.subject, e.subject);
    assert.ok(!/\{first|\{guide_pdf_url\}|\{state_slug\}|\{\{|images\//.test(m.html), `leftover in email ${i + 1}`);
    assert.match(m.html, /Hi Jamie,/);
    if (i === 0) assert.ok(/href="[^"]*\/api\/mgp-guide\/confirm\?t=/.test(m.html), "email 1 button is the confirm link");
    else assert.ok(m.html.includes(`href="${e.url}`), `button link in email ${i + 1}`);
    assert.ok(m.html.includes(e.preheader.replace(/'/g, "&#39;")) || m.html.includes(e.preheader), `preheader in email ${i + 1}`);
    const imgs = [...m.html.matchAll(/<img[^>]+src="([^"]+)"/g)].map((x) => x[1]);
    assert.equal(imgs.length, 1); // header image only: no logo at the top (Neil 2026-12-25)
    assert.ok(!imgs.some((s) => s.endsWith("/mgp.png")), "no top logo");
    for (const src of imgs) assert.match(src, /^https:\/\/d2vm0l3c6tu9qp\.cloudfront\.net\/email\/mgp-find-your-club\/0[1-6]-day-\d\d\.jpg$/);
    assert.ok(!/Neil Crawford/.test(m.html), "no sign-off (Neil 2026-12-25: the emails already come from him)");
    assert.match(m.html, /<h1 class="heading"[^>]*>[^<]+\.<\/h1>/); // benefit headline under the header image
    assert.match(m.html, /Unsubscribe<\/a>/);
    assert.match(m.html, /1111 Brookhill Way, Cary, NC 27519/);
    // Copy rules: no "fun games", no big counts, no NPL.
    assert.ok(!/fun games|\b\d{1,3},\d{3}\b|\bNPL\b/i.test(m.html), `copy rule in email ${i + 1}`);
  });
  assert.ok(mails[2].html.includes('href="https://myguestplayers.com/top-soccer-clubs#north-carolina"'));
  assert.match(mails[2].html, />See the top clubs in North Carolina<\/a>/); // email 3 names the state on its button
  const noState = store.buildGuideMail({ id: "n", email: "n@example.com", first_name: "", state: null }, 3, CLUB_GUIDE);
  assert.ok(noState.html.includes('href="https://myguestplayers.com/top-soccer-clubs"'));
  assert.match(noState.html, />Find your state<\/a>/);
  assert.match(noState.html, /Hi there,/);
  assert.match(mails[3].html, /myguestplayers\.com\/contact/);
  assert.match(mails[5].html, /It's free to use\./);
  const escaped = store.buildGuideMail({ id: "n", email: "n@example.com", first_name: "<b>Al" }, 1, CLUB_GUIDE);
  assert.ok(!escaped.html.includes("<b>Al"));

  const out = process.env.CLUB_GUIDE_SAMPLES_DIR;
  if (out) {
    mkdirSync(out, { recursive: true });
    const name = (i: number) => `${String(i + 1).padStart(2, "0")}-day-${String(CLUB_GUIDE_EMAILS[i].day).padStart(2, "0")}.html`;
    mails.forEach((m, i) => writeFileSync(join(out, name(i)), m.html));
    writeFileSync(join(out, "03-day-05-no-state.html"), noState.html);
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    writeFileSync(join(out, "index.html"), `<!doctype html><meta charset="utf-8"><title>Find Your Club emails</title><body style="font:16px/1.5 Arial;padding:20px;color:#0f3154"><h1>Find Your Club: the 6 emails (samples, not sent).</h1><p>From: ${esc(mails[0].from)} · Reply-to: ${esc(mails[0].replyTo)} · Sample parent: Jamie, state North Carolina.</p><ol>${mails.map((m, i) => `<li>Day ${CLUB_GUIDE_EMAILS[i].day}: <a href="${name(i)}">${esc(m.subject)}</a>${i === 2 ? ` · <a href="03-day-05-no-state.html">no state picked</a>` : ""}</li>`).join("")}</ol><p>Neil is BCC'd on the first send of each email per day (daily-bcc keys mgp-club-guide:1 to 6).</p><p>After email 6 the parent joins the Evergreen newsletter a day later. Daily cron 15:45 UTC.</p>`);
  }
  store.__setGuideSqlForTests(null);
});
