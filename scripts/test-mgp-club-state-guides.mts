// Checks for the per-state "Find Your Club" PDFs (src/lib/mgp-guide/club/state-pdfs.ts, built by
// scripts/build-state-club-guides.mts): every state on /top-soccer-clubs and in the popup (50 + DC) maps to its own PDF,
// the PDF is in public/ and under 4 MB, email 1 sends it (and the national PDF with no state), emails 2-6 don't change.
//   npx tsx --test scripts/test-mgp-club-state-guides.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync, readdirSync } from "node:fs";
import { join } from "node:path";

process.env.BEST_FIT_SECRET ||= "test-secret-not-real";
process.env.DATABASE_URL ||= "postgresql://stub:stub@stub.invalid/stub";

const pdfs = await import("../src/lib/mgp-guide/club/state-pdfs");
const club = await import("../src/lib/mgp-guide/club/sequence");
const { clubGuideEmailHtml } = await import("../src/lib/mgp-guide/club/emails");
const { US_STATES } = await import("../src/lib/best-fit/shared");
const { US_STATE_CODES } = await import("../src/lib/guest-community");

const POPUP_SLUGS = US_STATES.slice(0, 51).map(([, n]) => club.clubStateSlug(n));
const unsub = "https://myguestplayers.com/api/mgp-guide/unsubscribe?t=x";

test("51 guides: the page's states (50 + DC) = the popup's states = the PDF list", () => {
  assert.equal(pdfs.STATE_GUIDE_NAMES.length, 51);
  assert.deepEqual([...pdfs.STATE_GUIDE_NAMES], Object.keys(US_STATE_CODES).sort((a, b) => a.localeCompare(b)));
  const popup = US_STATES.filter(([c]) => c in Object.fromEntries(Object.entries(US_STATE_CODES).map(([n, c2]) => [c2, n]))).map(([, n]) => club.clubStateSlug(n));
  assert.equal(popup.length, 51);
  assert.deepEqual([...popup].sort(), pdfs.STATE_GUIDE_NAMES.map((n) => club.clubStateSlug(n)).sort());
  for (const s of POPUP_SLUGS) assert.ok(pdfs.stateGuideName(s), s);
});

test("state -> PDF: each state its own file; no state or unknown -> the national PDF", () => {
  assert.equal(pdfs.clubGuidePdfUrl("north-carolina"), "https://myguestplayers.com/guides/find-your-club/north-carolina.pdf");
  assert.equal(pdfs.clubGuidePdfUrl("district-of-columbia"), "https://myguestplayers.com/guides/find-your-club/district-of-columbia.pdf");
  assert.equal(pdfs.clubGuidePdfUrl(null), club.CLUB_GUIDE_PDF_URL);
  assert.equal(pdfs.clubGuidePdfUrl(""), club.CLUB_GUIDE_PDF_URL);
  assert.equal(pdfs.clubGuidePdfUrl("narnia"), club.CLUB_GUIDE_PDF_URL);
  const urls = new Set(pdfs.STATE_GUIDE_NAMES.map((n) => pdfs.clubGuidePdfUrl(club.clubStateSlug(n))));
  assert.equal(urls.size, 51);
});

test("every state PDF is in public/, a real PDF, under 4 MB; no stray files", () => {
  const dir = join(process.cwd(), "public", "guides", "find-your-club");
  for (const n of pdfs.STATE_GUIDE_NAMES) {
    const f = join(process.cwd(), "public", pdfs.stateGuidePublicPath(club.clubStateSlug(n)));
    assert.ok(existsSync(f), `missing ${f}`);
    const size = statSync(f).size;
    assert.ok(size > 50_000 && size < 4 * 1024 * 1024, `${n}: ${size} bytes`);
  }
  assert.equal(readdirSync(dir).filter((f) => f.endsWith(".pdf")).length, 51);
});

test("email 1 sends the state's PDF and names the state; no state = the approved email word for word", () => {
  const nc = clubGuideEmailHtml(1, { first: "Jamie", unsubscribeUrl: unsub, state: "north-carolina" });
  assert.equal(nc.subject, "Your guide: Top-ranked soccer clubs in North Carolina");
  assert.ok(nc.html.includes('href="https://myguestplayers.com/guides/find-your-club/north-carolina.pdf"'));
  assert.ok(!nc.html.includes(club.CLUB_GUIDE_PDF_URL));
  assert.match(nc.html, /the clubs with the most top-ranked teams in North Carolina,/);
  assert.ok(!/every state/.test(nc.html));
  const dc = clubGuideEmailHtml(1, { first: "Jamie", unsubscribeUrl: unsub, state: "district-of-columbia" });
  assert.ok(dc.html.includes("/guides/find-your-club/district-of-columbia.pdf"));
  for (const state of [null, "", "narnia"]) {
    const m = clubGuideEmailHtml(1, { first: "Jamie", unsubscribeUrl: unsub, state });
    assert.equal(m.subject, club.CLUB_GUIDE_EMAILS[0].subject);
    assert.ok(m.html.includes(`href="${club.CLUB_GUIDE_PDF_URL}"`));
    assert.match(m.html, /in every state and in the big metro areas/);
  }
  for (const s of POPUP_SLUGS) assert.ok(clubGuideEmailHtml(1, { first: "", unsubscribeUrl: unsub, state: s }).html.includes(`/find-your-club/${s}.pdf`), s);
});

test("emails 2-6 are the same with or without a state (email 3 links to the state anchor and names it)", () => {
  for (let step = 2; step <= 6; step++) {
    const a = clubGuideEmailHtml(step, { first: "Jamie", unsubscribeUrl: unsub, state: "texas" });
    const b = clubGuideEmailHtml(step, { first: "Jamie", unsubscribeUrl: unsub, state: null });
    assert.equal(a.subject, club.CLUB_GUIDE_EMAILS[step - 1].subject);
    assert.ok(!a.html.includes("/guides/find-your-club/"));
    if (step === 3) { assert.ok(a.html.includes("top-soccer-clubs#texas")); assert.ok(a.html.includes(">See the top clubs in Texas</a>")); }
    else if (step === 5) { assert.equal(a.html, b.html); assert.ok(a.html.includes("20 Questions to Ask Before Choosing a Club.</p>")); }
    else assert.equal(a.html, b.html);
  }
});

test("accent colors: 51 states, valid hex, readable (AA) variants on white, navy and the fill", async () => {
  const { readFileSync } = await import("node:fs");
  const { accentVars, contrast, NAVY_BASE } = await import("./state-club-guides/accent");
  const table = JSON.parse(readFileSync(join(process.cwd(), "scripts", "state-club-guides", "accent-colors.json"), "utf8")).states as Record<string, { hex: string; school: string; source: string }>;
  assert.deepEqual(Object.keys(table).sort(), Object.values(US_STATE_CODES).sort());
  for (const [code, row] of Object.entries(table)) {
    assert.match(row.hex, /^#[0-9A-Fa-f]{6}$/, code);
    assert.ok(row.school && row.source, code);
    const v = accentVars(code);
    assert.ok(contrast(v.h, "#ffffff") >= 3, `${code} heading on white`);
    assert.ok(contrast(v.d, NAVY_BASE) >= 3, `${code} accent on navy`);
    assert.ok(contrast(v.acc, v.on) >= 4.5, `${code} text on the color`);
  }
});
