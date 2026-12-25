// Unit checks for the club search sign-up wall's email confirmation (src/lib/mgp-guide/club/wall.ts, the store helpers):
// signed confirm links (90 days, return path, our hosts only), the unlock cookie only from a real confirmation, the
// confirm email (headline first, no logo, button, mailing address), and confirmed_at in the store (database in memory).
// Also: the state landing page config (./landing.ts) and email 1's club list link.
//   npx tsx --test scripts/test-mgp-club-wall.mts
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.BEST_FIT_SECRET ||= "test-secret-not-real";
process.env.DATABASE_URL ||= "postgresql://stub:stub@stub.invalid/stub";

const wall = await import("../src/lib/mgp-guide/club/wall");
const token = await import("../src/lib/best-fit/token");
const store = await import("../src/lib/mgp-guide/store");
const { CLUB_GUIDE } = await import("../src/lib/mgp-guide/guides");

test("return path: same-site paths only, else /clubs", () => {
  assert.equal(wall.cleanReturnPath("/clubs?state=NC"), "/clubs?state=NC");
  assert.equal(wall.cleanReturnPath("/top-soccer-clubs#north-carolina"), "/top-soccer-clubs#north-carolina");
  for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "", "clubs", "/api/mgp-guide/confirm", "/x<script>", 5, null]) {
    assert.equal(wall.cleanReturnPath(bad), "/clubs", String(bad));
  }
});

test("confirm link: on the host they signed up on (ours only), signed, carries the lead and the page", () => {
  assert.equal(wall.confirmOrigin("myguestplayers.com"), "https://myguestplayers.com");
  assert.equal(wall.confirmOrigin("soccer-directory-git-club-search-wall-dunduras-projects.vercel.app"), "https://soccer-directory-git-club-search-wall-dunduras-projects.vercel.app");
  assert.equal(wall.confirmOrigin("evil.com"), "https://myguestplayers.com");
  assert.equal(wall.confirmOrigin(null), "https://myguestplayers.com");
  const url = wall.wallConfirmUrl("https://myguestplayers.com", "lead-1", "/clubs?state=NC");
  assert.match(url, /^https:\/\/myguestplayers\.com\/api\/mgp-guide\/confirm\?t=/);
  const t = new URL(url).searchParams.get("t");
  assert.deepEqual(wall.readWallConfirmToken(t), { leadId: "lead-1", returnPath: "/clubs?state=NC" });
  assert.equal(wall.readWallConfirmToken(t + "x"), null);
  assert.equal(wall.readWallConfirmToken(token.signToken("g", "lead-1|/clubs")), null); // another kind of token
});

test("confirm link expires after 90 days", () => {
  const t = new URL(wall.wallConfirmUrl("https://myguestplayers.com", "lead-1", "/clubs")).searchParams.get("t");
  const now = Date.now;
  try {
    Date.now = () => now() + 89 * 86400_000;
    assert.notEqual(wall.readWallConfirmToken(t), "expired");
    Date.now = () => now() + 91 * 86400_000;
    assert.equal(wall.readWallConfirmToken(t), "expired");
  } finally { Date.now = now; }
});

test("unlock cookie: only a signed value counts (the old '1' cookie or a made-up value don't)", () => {
  assert.ok(wall.confirmedCookieOk(wall.confirmedCookieValue("lead-1")));
  for (const bad of ["1", "", undefined, null, token.signToken("w", "lead-1|/clubs"), wall.confirmedCookieValue("lead-1") + "x"]) {
    assert.equal(wall.confirmedCookieOk(bad as string), false, String(bad));
  }
  assert.equal(wall.CONFIRM_COOKIE_MAX_AGE, 365 * 86400);
});

test("confirm email: headline first (no logo), the button links the confirm URL, mailing address, no old filler copy", () => {
  const url = wall.wallConfirmUrl("https://myguestplayers.com", "lead-1", "/clubs");
  const m = wall.wallConfirmEmail({ first: "Jamie <b>", url });
  assert.equal(m.subject, "Confirm your email to see every club");
  assert.match(m.html, /<h1 class="heading"[^>]*>Confirm your email to see every club\.<\/h1>/);
  assert.ok(!/<img/i.test(m.html), "no logo or image at the top");
  assert.ok(m.html.indexOf("<h1") < m.html.indexOf("Hi Jamie"), "headline before the text");
  assert.ok(m.html.includes("Hi Jamie,"), "first name only, escaped");
  assert.ok(m.html.includes(`href="${url.replace(/&/g, "&amp;")}"`));
  assert.match(m.html, />Confirm my email<\/a>/);
  assert.match(m.html, /1111 Brookhill Way, Cary, NC 27519/);
  assert.ok(!/occasional MyGuestPlayers update|\bNPL\b/i.test(m.html));
  assert.ok(wall.wallConfirmEmail({ first: "", url }).html.includes("Hi there,"));
});

test("store: confirmed_at is set on the lead, first click wins; unknown lead is not confirmed", async () => {
  const rows = new Map<string, { id: string; email: string; sequence: string; confirmed_at: string | null }>([
    ["lead-1", { id: "lead-1", email: "jamie@example.com", sequence: CLUB_GUIDE.sequence, confirmed_at: null }],
  ]);
  const fake = async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const q = strings.join("?");
    if (/^\s*(CREATE|ALTER)/.test(q)) return [];
    if (q.includes("SELECT id FROM mgp_guide_leads")) return [...rows.values()].filter((r) => r.email === values[0] && r.sequence === values[1]).map((r) => ({ id: r.id }));
    if (q.includes("SET confirmed_at")) {
      const r = rows.get(String(values[0]));
      if (!r) return [];
      r.confirmed_at ??= "2026-12-25T12:00:00Z";
      return [{ id: r.id }];
    }
    throw new Error("unexpected query: " + q);
  };
  store.__setGuideSqlForTests(fake as never);
  try {
    assert.equal(await store.guideLeadId("Jamie@Example.com", CLUB_GUIDE), "lead-1");
    assert.equal(await store.guideLeadId("other@example.com", CLUB_GUIDE), null);
    assert.equal(await store.confirmGuideLead("lead-1"), true);
    const first = rows.get("lead-1")!.confirmed_at;
    assert.equal(await store.confirmGuideLead("lead-1"), true);
    assert.equal(rows.get("lead-1")!.confirmed_at, first);
    assert.equal(await store.confirmGuideLead("nope"), false);
  } finally { store.__setGuideSqlForTests(null); }
});

test("state landing pages: only published states, NC first; popup off until all are published", async () => {
  const L = await import("../src/lib/mgp-guide/club/landing");
  const fs = await import("node:fs");
  assert.ok(L.PUBLISHED_GUIDE_STATES.includes("north-carolina"));
  const nc = L.landingState("north-carolina")!;
  assert.equal(nc.name, "North Carolina");
  assert.equal(nc.areas, "the Triangle and Charlotte");
  assert.equal(nc.ogImage, "/guides/club-guide/north-carolina-facebook.jpg");
  assert.equal(L.landingPath("north-carolina"), "/club-guide/north-carolina");
  for (const bad of ["texas", "nowhere", "", null, "NORTH-CAROLINA-x"]) assert.equal(L.landingState(bad), null, String(bad));
  assert.equal(L.ALL_GUIDE_STATES_PUBLISHED, false);
  for (const s of L.PUBLISHED_GUIDE_STATES) {
    const st = L.landingState(s)!;
    assert.ok(st, s);
    for (const f of [st.cover, st.hero, st.ogImage, ...st.crests.map((c) => c.src)]) assert.ok(fs.existsSync(`public${f}`), `${s}: ${f}`);
    assert.ok(fs.existsSync(`public/guides/find-your-club/${s}.pdf`), `${s}: PDF`);
    for (const c of st.crests) assert.ok(c.alt.trim(), `${s}: crest alt`);
  }
  assert.deepEqual(L.landingState("north-carolina")!.crests.map((c) => c.alt),
    ["NCFC Youth", "Inter Development Fútbol (IDF)", "Charlotte Soccer Academy", "Wake FC", "Charlotte Independence", "NC Fusion"]);
});

test("guide email 1 is just the guide: the state PDF, Neil's copy, no extra button", async () => {
  const { clubGuideEmailHtml } = await import("../src/lib/mgp-guide/club/emails");
  const a = clubGuideEmailHtml(1, { first: "Neil", unsubscribeUrl: "https://myguestplayers.com/u/x", state: "north-carolina" });
  assert.equal(a.subject, "Your North Carolina soccer club guide");
  assert.ok(a.html.includes('href="https://myguestplayers.com/guides/find-your-club/north-carolina.pdf"'));
  assert.ok(a.html.includes(">Download My Free Guide</a>") && a.html.includes("It's ready for you."));
  assert.ok(!a.html.includes("Confirm and see") && !a.html.includes("One important thing"));
  const b = clubGuideEmailHtml(1, { first: "", unsubscribeUrl: "https://myguestplayers.com/u/x" });
  assert.equal(b.subject, "Your soccer club guide");
});

test("the book is the confirmation: email 1's red button is a signed confirm link back to the page they signed up on", async () => {
  const mail = store.buildGuideMail({ id: "lead-9", email: "p@example.com", first_name: "Pat", state: "north-carolina", origin: "https://soccer-directory-git-x.vercel.app", ret: "/teams" }, 1, CLUB_GUIDE);
  const m = /href="(https:\/\/soccer-directory-git-x\.vercel\.app\/api\/mgp-guide\/confirm\?t=[^"]+)"[^>]*>Download My Free Guide</.exec(mail.html);
  assert.ok(m, "confirm button");
  const t = new URL(m![1].replace(/&amp;/g, "&")).searchParams.get("t")!;
  assert.deepEqual(wall.readWallConfirmToken(t), { leadId: "lead-9", returnPath: "/guides/find-your-club/north-carolina.pdf" });
  // cron retry (no origin): myguestplayers.com, back to the state's list
  const r = store.buildGuideMail({ id: "lead-9", email: "p@example.com", first_name: "Pat", state: "north-carolina" }, 1, CLUB_GUIDE);
  const t2 = new URL(/href="(https:\/\/myguestplayers\.com\/api\/mgp-guide\/confirm\?t=[^"]+)"/.exec(r.html)![1]).searchParams.get("t")!;
  assert.deepEqual(wall.readWallConfirmToken(t2), { leadId: "lead-9", returnPath: "/guides/find-your-club/north-carolina.pdf" });
  // other emails and other guides: no confirm link
  assert.ok(!store.buildGuideMail({ id: "lead-9", email: "p@example.com", first_name: "Pat", state: "north-carolina" }, 2, CLUB_GUIDE).html.includes("/api/mgp-guide/confirm"));
});

test("every MGP guide email CTA button is red (#DC373E), none navy", async () => {
  const fs = await import("node:fs");
  for (const f of ["src/lib/mgp-guide/templates.ts", "src/lib/mgp-guide/club/templates.ts", "src/lib/mgp-guide/futsal/templates.ts", "src/lib/mgp-guide/club/wall.ts"]) {
    const t = fs.readFileSync(f, "utf8");
    assert.ok(!t.includes("background:#0f3154"), `${f}: navy button`);
    assert.ok(t.includes("border-radius:36px;color:#fff;background:#dc373e"), `${f}: red button`);
  }
  const m = wall.wallConfirmEmail({ first: "Neil", url: "https://myguestplayers.com/api/mgp-guide/confirm?t=x" });
  assert.match(m.html, /background:#dc373e[^>]*>Confirm my email</);
});
