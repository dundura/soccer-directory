// Unit check for the pro/rel ebook gate (no DB, no network, no email): tokens, email match, email links.
// Run: BEST_FIT_SECRET=test npx tsx scripts/check-prorel-gate.mts
import assert from "node:assert/strict";
import { prorelAccessToken, readProrelAccessToken, prorelEmailMatches, prorelCookieValue, prorelCookieOk, prorelLinks } from "../src/lib/mgp-guide/prorel/access";
import { prorelGuideEmailHtml } from "../src/lib/mgp-guide/prorel/emails";

const t = prorelAccessToken("lead-1", "Parent@Example.com");
assert.ok(!t.includes("example"), "email must not be in the token");
assert.ok(!Buffer.from(t.split(".")[0], "base64url").toString().toLowerCase().includes("example"), "email must not be in the payload");
const tok = readProrelAccessToken(t)!;
assert.equal(tok.leadId, "lead-1");
assert.ok(prorelEmailMatches(tok, " parent@example.com "));
assert.ok(!prorelEmailMatches(tok, "friend@example.com"));
assert.ok(!prorelEmailMatches(tok, ""));
assert.equal(readProrelAccessToken(t.slice(0, -2) + "xx"), null);
assert.equal(readProrelAccessToken(prorelCookieValue("lead-1")), null, "cookie token is not a link token");
assert.ok(prorelCookieOk(prorelCookieValue("lead-1")));
assert.ok(!prorelCookieOk(t), "link token is not a cookie");

const links = prorelLinks(t);
for (let step = 1; step <= 5; step++) {
  const { subject, html } = prorelGuideEmailHtml(step, { first: "Sam", unsubscribeUrl: "https://myguestplayers.com/api/mgp-guide/unsubscribe?t=x", accessToken: t });
  assert.ok(!/guides\/prorel\/prorel-/.test(html), `email ${step}: public PDF link left`);
  assert.ok(html.includes(links.read), `email ${step}: tokenized read link missing`);
  if (step === 1) {
    assert.ok(html.includes(links.file("guide")));
    assert.ok(!html.includes("One-page summary") && !html.includes(">FAQ<"), "email 1: summary/FAQ links removed");
  }
  if (step === 2) {
    assert.equal(subject, "Before you pick a club, ask these 20 questions.");
    assert.ok(html.includes("https://www.anytime-soccer.com/20-questions-every-parent-should-ask") && html.includes("Get the 20 questions"));
    assert.ok(!html.includes("ball mastery"));
  }
}
assert.throws(() => prorelGuideEmailHtml(1, { first: "Sam", unsubscribeUrl: "https://x/u" }));
console.log("prorel gate checks passed");
