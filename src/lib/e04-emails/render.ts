// E04 email look for Soccer Near Me + MyGuestPlayers (Neil approved 2026-12-25, Downloads/E04 SNM MyGuestPlayers Emails (handoff)).
// One layout for both brands; each email is a Handlebars-style template in ./templates.ts. Values are HTML-escaped.
// Heroes (1200x600, -boys / -girls) and logos are on S3 (anytime-soccer-media, email/e04/) behind CloudFront.
import { E04_TEMPLATES, type E04Template } from "./templates";
import { addMailingAddress } from "@/lib/mailing-address";

export type { E04Template };
export type E04Brand = "snm" | "mgp";
export type HeroGender = "boys" | "girls";

export const E04_ASSETS = "https://d2vm0l3c6tu9qp.cloudfront.net/email/e04";
export const E04_SITE_NAME: Record<E04Brand, string> = { snm: "Soccer Near Me", mgp: "MyGuestPlayers" };
export const E04_LOGO: Record<E04Brand, string> = {
  snm: `${E04_ASSETS}/logos/soccer-near-me/snm-logo.png`,
  mgp: `${E04_ASSETS}/logos/myguestplayers/homepage-ring-logo-header.png`,
};
export const e04HeroUrl = (template: E04Template, g: HeroGender) => `${E04_ASSETS}/heroes/${template}-${g}.jpg`;

/** Girls hero when any hint says girls/women (a gender field, a team or tryout name, a rankings path); else boys. */
export function heroGender(...hints: (string | null | undefined)[]): HeroGender {
  const girls = hints.some((h) => /\b(girls?|women|womens|female|ladies)\b/i.test(String(h ?? "")) || /^\s*(g|f)\s*$/i.test(String(h ?? "")));
  const boys = hints.some((h) => /\b(boys?|men|mens|male)\b/i.test(String(h ?? "")));
  return girls && !boys ? "girls" : "boys";
}

const esc = (v: string) =>
  v.replace(/[&<>"'{}]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "{": "&#123;", "}": "&#125;" })[c]!);

export type E04Values = Record<string, string | boolean | null | undefined>;

/** Renders a template: {{#if x}}a{{else}}b{{/if}} (no nesting) and {{x}} (escaped). Throws on a missing value or a
 *  leftover tag, so a broken email never goes out. */
export function renderTemplate(src: string, values: E04Values): string {
  let html = src.replace(/\{\{#if (\w+)\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{\/if\}\}/g, (_m, key: string, yes: string, no = "") =>
    values[key] ? yes : no);
  html = html.replace(/\{\{(\w+)\}\}/g, (_m, key: string) => {
    const v = values[key];
    if (v == null || typeof v === "boolean") throw new Error(`E04 email: no value for {{${key}}}`);
    return esc(String(v));
  });
  if (html.includes("{{")) throw new Error("E04 email: leftover template tag");
  return html;
}

export type E04Options = {
  brand: E04Brand;
  g: HeroGender;
  /** The email's subject: also used as the page <title>. */
  subject: string;
  values: E04Values;
  /** Copy swaps on the template before rendering (exact text -> text), e.g. the player version of the alert. */
  swaps?: [string, string][];
};

/** The finished HTML for one E04 email. first_name falls back to "there" ("Hi there,"). */
export function e04Html(template: E04Template, o: E04Options): string {
  let src: string = E04_TEMPLATES[template];
  for (const [from, to] of o.swaps ?? []) {
    if (!src.includes(from)) throw new Error(`E04 email: swap text not found in ${template}`);
    src = src.split(from).join(to);
  }
  const first = String(o.values.first_name ?? "").trim();
  // No name: "Welcome." rather than "Welcome, there." (the "Hi there," greetings stay).
  if (!first) src = src.replace("Welcome, {{first_name}}.", "Welcome.");
  const html = renderTemplate(src, {
    site_name: E04_SITE_NAME[o.brand],
    logo_url: E04_LOGO[o.brand],
    hero_url: e04HeroUrl(template, o.g),
    ...o.values,
    first_name: first || "there",
  });
  // CAN-SPAM: the business mailing address under the Unsubscribe / email preferences link.
  return addMailingAddress(html.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(o.subject)}</title>`), o.brand);
}

/** First word of a name, or "". */
export const firstNameOf = (name: string | null | undefined) => String(name ?? "").trim().split(/\s+/)[0] || "";
