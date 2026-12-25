// Run: npx tsx --test src/lib/daily-bcc.test.ts
// Neil's daily BCC: first send of each email key per New York day, against an in-memory stand-in for the table.
import { test } from "node:test";
import assert from "node:assert/strict";
import { NEIL, claimDailyBcc, dailyBcc, etDay, resetDailyBccForTests, sendWithDailyBcc, type BccStore } from "./daily-bcc";

function fakeStore() {
  const rows = new Set<string>();
  const store: BccStore = {
    async claim(k, d) { const id = `${k}@${d}`; if (rows.has(id)) return false; rows.add(id); return true; },
    async release(k, d) { rows.delete(`${k}@${d}`); },
  };
  return { rows, store };
}
const at = (iso: string) => new Date(iso);

test("New York day boundary", () => {
  assert.equal(etDay(at("2026-12-25T04:30:00Z")), "2026-12-24");
  assert.equal(etDay(at("2026-12-25T05:30:00Z")), "2026-12-25");
});

test("first send of a key each day only; other keys are separate", async () => {
  resetDailyBccForTests();
  const { store } = fakeStore();
  const day = at("2026-12-25T15:00:00Z");
  assert.equal(await claimDailyBcc("a", day, store), true);
  assert.equal(await claimDailyBcc("a", day, store), false);
  assert.equal(await claimDailyBcc("b", day, store), true);
  assert.equal(await claimDailyBcc("a", at("2026-12-26T15:00:00Z"), store), true);
});

test("the table, not memory, decides across instances", async () => {
  resetDailyBccForTests();
  const { store } = fakeStore();
  const day = at("2026-12-25T15:00:00Z");
  assert.equal(await claimDailyBcc("k", day, store), true);
  resetDailyBccForTests(); // another lambda / a redeploy
  assert.equal(await claimDailyBcc("k", day, store), false);
});

test("database down: memory decides (Neil still gets one)", async () => {
  resetDailyBccForTests();
  const broken: BccStore = { claim: async () => { throw new Error("down"); }, release: async () => {} };
  const err = console.error; console.error = () => {};
  try {
    assert.equal(await claimDailyBcc("x", undefined, broken), true);
    assert.equal(await claimDailyBcc("x", undefined, broken), false);
  } finally { console.error = err; }
});

test("dailyBcc keeps other BCCs, replaces Neil's, skips mail addressed to Neil", async () => {
  resetDailyBccForTests();
  const { store } = fakeStore();
  const now = at("2026-12-25T15:00:00Z");
  assert.deepEqual(await dailyBcc("w", ["p@x.com"], ["m@x.com", NEIL], now, store), { bcc: ["m@x.com", NEIL], claimed: true });
  assert.deepEqual(await dailyBcc("w", ["q@x.com"], ["m@x.com", NEIL], now, store), { bcc: ["m@x.com"], claimed: false });
  assert.deepEqual(await dailyBcc("w2", "r@x.com", undefined, now, store), { bcc: [NEIL], claimed: true });
  assert.deepEqual(await dailyBcc("w3", [NEIL], [NEIL], now, store), { bcc: undefined, claimed: false });
  // Mail to Neil doesn't use up the day's copy.
  assert.deepEqual(await dailyBcc("w3", "s@x.com", undefined, now, store), { bcc: [NEIL], claimed: true });
});

test("sendWithDailyBcc: one BCC a day; a failed send hands it back", async () => {
  resetDailyBccForTests();
  const { store } = fakeStore();
  const sent: { to: string; bcc?: string[] }[] = [];
  let fail = false;
  const client = { emails: { send: async (p: { to: string; bcc?: string[]; subject: string }) => {
    if (fail) return { error: { message: "rejected" } };
    sent.push(p); return { error: null };
  } } };
  fail = true;
  await sendWithDailyBcc(client, "seq:1", { to: "a@x.com", subject: "s" }, store);
  fail = false;
  await sendWithDailyBcc(client, "seq:1", { to: "b@x.com", subject: "s" }, store);
  await sendWithDailyBcc(client, "seq:1", { to: "c@x.com", subject: "s" }, store);
  await sendWithDailyBcc(client, "seq:2", { to: "d@x.com", subject: "t" }, store);
  assert.deepEqual(sent.map((m) => m.bcc), [[NEIL], undefined, [NEIL]]);
  assert.ok(!("bcc" in sent[1]));

  // A thrown error releases too.
  resetDailyBccForTests();
  const boom = { emails: { send: async (_p: { to: string }) => { throw new Error("network"); } } };
  await assert.rejects(sendWithDailyBcc(boom, "seq:3", { to: "e@x.com" }, store));
  const ok = { emails: { send: async (p: { to: string; bcc?: string[] }) => p } };
  assert.deepEqual((await sendWithDailyBcc(ok, "seq:3", { to: "f@x.com" }, store)).bcc, [NEIL]);
});
