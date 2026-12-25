// Run: npx tsx --test src/lib/resources-search.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeEntry, placeLine, queryWords, searchResources, MAX_QUERY, MAX_RESULTS } from "./resources-search";

const entries = [
  makeEntry({ title: "Coach Sam Training", type: "Trainer", href: "/trainers/sam", line: placeLine("Cary", "NC"), person: "Ball mastery", description: "<p>Private sessions</p>" }),
  makeEntry({ title: "The Driveway Dream", type: "Book", href: "/books-and-authors/driveway", line: "By Neil Crawford", person: "Neil Crawford" }),
  makeEntry({ title: "Inside Scoop", type: "Podcast", href: "/podcasts/inside-scoop", line: "Hosted by Neil Crawford", person: "Neil Crawford", description: "Youth soccer interviews with coaches" }),
  makeEntry({ title: "Soccer Parents Group", type: "Facebook group", href: "/facebook-groups/parents", line: "Raleigh, NC" }),
  makeEntry({ title: "Free 30-Day Plan", type: "Free resource", href: "https://example.com/30", line: "Training plan", external: true }),
];

test("placeLine joins city and state and skips blanks", () => {
  assert.equal(placeLine("Cary", "NC"), "Cary, NC");
  assert.equal(placeLine("", "NC"), "NC");
  assert.equal(placeLine(undefined, null), "");
});

test("queryWords lower-cases, trims punctuation, dedupes and caps length", () => {
  assert.deepEqual(queryWords("  Neil, NEIL crawford! "), ["neil", "crawford"]);
  assert.deepEqual(queryWords(null), []);
  assert.ok(queryWords("x".repeat(500)).join("").length <= MAX_QUERY);
  assert.equal(queryWords("a b c d e f g h").length, 6);
});

test("needs 2+ characters", () => {
  assert.deepEqual(searchResources(entries, "c"), []);
  assert.deepEqual(searchResources(entries, "  "), []);
});

test("matches titles, people, places and descriptions; every word must match", () => {
  assert.deepEqual(searchResources(entries, "driveway").map((h) => h.href), ["/books-and-authors/driveway"]);
  assert.deepEqual(searchResources(entries, "cary").map((h) => h.href), ["/trainers/sam"]);
  assert.deepEqual(searchResources(entries, "interviews").map((h) => h.href), ["/podcasts/inside-scoop"]);
  assert.deepEqual(searchResources(entries, "neil podcast").map((h) => h.href), ["/podcasts/inside-scoop"]);
  assert.deepEqual(searchResources(entries, "zzz"), []);
});

test("HTML in descriptions is not matched as text", () => {
  assert.deepEqual(searchResources(entries, "<p>"), []);
});

test("title matches rank above description matches", () => {
  const list = [
    makeEntry({ title: "Weekly tips", type: "Blog post", href: "/blog/a", description: "A note about soccer parents" }),
    makeEntry({ title: "Soccer Parents Podcast", type: "Podcast", href: "/podcasts/b" }),
  ];
  assert.deepEqual(searchResources(list, "soccer parents").map((h) => h.href), ["/podcasts/b", "/blog/a"]);
});

test("hits carry type, line and external, not the match text; capped at 20; no duplicate links", () => {
  const [hit] = searchResources(entries, "30-day");
  assert.deepEqual(hit, { title: "Free 30-Day Plan", type: "Free resource", line: "Training plan", href: "https://example.com/30", external: true });
  const many = Array.from({ length: 50 }, (_, i) => makeEntry({ title: `Drill ${i}`, type: "Gear", href: `/gear/${i % 30}` }));
  const out = searchResources(many, "drill");
  assert.equal(out.length, MAX_RESULTS);
  assert.equal(new Set(out.map((h) => h.href)).size, out.length);
});
