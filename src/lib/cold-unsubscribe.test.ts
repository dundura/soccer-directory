// Run: npx tsx --test src/lib/cold-unsubscribe.test.ts
// Skip-after-unsubscribe for the cold emails, against a tiny in-memory stand-in for the Neon `sql` tag.
import { test } from "node:test";
import assert from "node:assert/strict";

process.env.BEST_FIT_SECRET ||= "test-secret";

type Row = Record<string, unknown>;
function fakeSql(otherOptOuts: Record<string, string[]> = {}) {
  const coldUnsubs = new Set<string>();
  const tag = async (strings: TemplateStringsArray, ...vals: unknown[]): Promise<Row[]> => {
    const q = strings.join("?").replace(/\s+/g, " ");
    if (/CREATE TABLE IF NOT EXISTS cold_unsubscribes/.test(q)) return [];
    if (/INSERT INTO cold_unsubscribes/.test(q)) { coldUnsubs.add(String(vals[0])); return []; }
    if (/FROM cold_unsubscribes/.test(q)) return coldUnsubs.has(String(vals[0])) ? [{ "?column?": 1 }] : [];
    const table = q.match(/FROM (\w+)/)?.[1] ?? "";
    if (!(table in otherOptOuts)) throw new Error(`relation "${table}" does not exist`);
    return otherOptOuts[table].includes(String(vals[0])) ? [{ "?column?": 1 }] : [];
  };
  return tag as never;
}

test("an address is skipped after it unsubscribes", async () => {
  const { isColdUnsubscribed, unsubscribeCold } = await import("./cold-unsubscribe");
  const sql = fakeSql();
  assert.equal(await isColdUnsubscribed("Coach@Club.org", sql), false);
  await unsubscribeCold("  coach@club.ORG ", sql);
  assert.equal(await isColdUnsubscribed("Coach@Club.org", sql), true);
  assert.equal(await isColdUnsubscribed("other@club.org", sql), false);
});

test("an opt-out from another MGP/SNM list also stops cold emails", async () => {
  const { isColdUnsubscribed } = await import("./cold-unsubscribe");
  const sql = fakeSql({ snm_mgp_followups: ["dad@example.com"] });
  assert.equal(await isColdUnsubscribed("dad@example.com", sql), true);
  assert.equal(await isColdUnsubscribed("mom@example.com", sql), false);
});

test("the signed link round-trips and a forged one fails", async () => {
  const { coldUnsubscribeUrl, coldUnsubscribeEmail } = await import("./cold-unsubscribe");
  const t = new URL(coldUnsubscribeUrl("Coach@Club.org")).searchParams.get("t");
  assert.equal(coldUnsubscribeEmail(t), "coach@club.org");
  assert.equal(coldUnsubscribeEmail(`${t}x`), null);
  assert.equal(coldUnsubscribeEmail(null), null);
});

test("every cold email has the Unsubscribe link and the mailing address", async () => {
  const { COLD_EMAILS } = await import("./cold-emails");
  const { coldUnsubscribeUrl } = await import("./cold-unsubscribe");
  const url = coldUnsubscribeUrl("coach@club.org");
  for (const e of COLD_EMAILS) {
    const html = e.html("Example FC", "coach@club.org", "Sam", url);
    assert.ok(html.includes(`href="${url.replace(/&/g, "&amp;")}">Unsubscribe</a>`), `email ${e.n} link`);
    assert.ok(html.includes("1111 Brookhill Way, Cary, NC 27519"), `email ${e.n} address`);
  }
});
