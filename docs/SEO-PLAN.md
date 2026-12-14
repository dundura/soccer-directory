# soccer-near-me.com SEO plan

Source: SEO audit 2026-12-13. Each "not found" item was checked against the live rendered HTML (curl of www.soccer-near-me.com on 2026-12-13) and the code in this repo. Nothing has been implemented yet.

## What the live HTML confirms

| Check | Live result |
|---|---|
| Canonical tag | Missing on home, /camps, /clubs/fireballs-fc, /blog, /blogs. Only /rankings has one. |
| og:url | /camps, /blog, /blogs, /rankings all report `https://www.soccer-near-me.com` (homepage). Club detail is correct. |
| Host | `soccer-near-me.com` → **307** (temporary) to www. `http://www` → 308. Neither is in code; it's Vercel domain settings. |
| /camps H1 | **None in the server HTML.** The H1 "Find a Soccer Camp" is in a client component, and the page's only server headings are footer H4s. Same for /blogs. |
| Club meta description | "youth occer club ... player of all level". Every letter **s** is stripped. |
| Homepage title | 65 characters. |
| JSON-LD | None on any sampled page (VideoObject only appears on detail pages with a video). |
| Sitemap | 10,169 URLs. **9,666 are /rankings pages**, only 71 clubs. Every lastmod is the build time (2026-12-11T13:01). |

## Root causes found in code

- **Missing "s" bug:** `.replace(/s+/g, " ")` should be `/\s+/g`. Found in 9 detail routes: clubs, futsal, scrimmages, services, special-events, teams, tournaments, trainers, tryouts. Camps is already correct.
- **No canonicals:** `src/lib/og.ts` `ogMeta()` never sets `alternates.canonical`. Index pages use static metadata with no `openGraph.url`, so they inherit the homepage URL from `src/app/layout.tsx`.
- **Client-side content:** index pages (clubs, camps, trainers, tryouts, blogs) render their H1, intro and filters in `filters.tsx` client components.
- **Fake lastmod:** `src/app/sitemap.ts` uses `new Date()` everywhere, even though every listing table has `updated_at`.

---

## PHASE 1: Quick wins (one PR)

Branch: `seo/phase-1`. Every item is a template or config change. **No data-model change is needed in Phase 1.**

### 1. Canonical tags + og:url per page
- **Change:**
  - Add a `canonical` path argument to `ogMeta()` in `src/lib/og.ts`. Have it set both `alternates.canonical` and `openGraph.url`.
  - Pass the path from every detail route's `generateMetadata`.
  - Add `alternates.canonical` and `openGraph.url` to static index metadata: `src/app/page.tsx` (new metadata export), clubs, camps, trainers, tryouts, blog, blogs, rankings and other index pages.
  - Set `canonical: "/"` on home.
- **Note:** `/rankings` and `/rankings/national/boys/u16` render the same table with different canonicals. Point `/rankings` at the U16 URL, or give `/rankings` its own content.
- **Risk:** Low. A wrong canonical can de-index a page, so the path must match the route exactly (no query string).
- **Verify:** View-source on one page of each type (`link rel="canonical"`, `og:url`). Search Console URL Inspection: "User-declared canonical".

### 2. One canonical host
- **Finding:** www is canonical (sitemap, robots and og:url all use www). Non-www currently returns **307 (temporary)**.
- **Change:** In Vercel → Project → Domains, set `soccer-near-me.com` to redirect to www with **308 (permanent)**. This is a dashboard setting, not code. Optionally, also add a host redirect in `next.config.ts`.
- **Risk:** Low.
- **Verify:** `curl -I https://soccer-near-me.com/clubs/fireballs-fc` shows 308 to the www URL, with the path kept.

### 3. Camps index H1 + intro
- **Finding:** "summer 2026" is only in the meta description (`src/app/camps/page.tsx` line 10), not in the title.
- **Change:**
  - In `src/app/camps/page.tsx`, render one server-side `<h1>Youth Soccer Camps Near You</h1>` plus 150+ words of intro copy above the client `CampFilters`.
  - Remove the H1 from `src/app/camps/filters.tsx` (lines 57-62) so there is only one.
  - Make the description's year dynamic, or drop it.
- **Apply the same server-side H1 + intro pattern to the clubs, trainers, tryouts and blogs index pages.** They have the same client-only H1 problem.
- **Content from Neil:** the intro copy. I can draft it for approval; no invented claims.
- **Risk:** Low.
- **Verify:** `curl` the raw HTML, with no JS. It should show exactly one `<h1>`.

### 4. Heading structure on listing templates
- **Change:**
  - Club detail (`src/app/clubs/[slug]/page.tsx`): change section headings from h3 to h2. That covers At a Glance (line 293), Practice Schedule (332), Open Positions (373), Photos & Video (413), Media (431) and Teams (456).
  - Same change in the shared components:
    - `featured-articles.tsx` line 23
    - `announcement-section.tsx` line 35
    - `review-section.tsx` line 169
    - `sponsors-section.tsx` line 8
    - `internal-link-block.tsx` line 185
  - Child items move from h4 to h3.
  - The sidebar club name (h3, line 134) and "Featured Article", "Share" and "Our Posts" (h4) become `<p>`/`<div>` with the same classes, because they come before the H1 in the DOM.
  - Apply the same pattern to the camp, trainer and tryout detail pages.
  - Footer column headings (h4 in `layout.tsx`) become non-heading elements.
- **Risk:** Low. Visual only if the CSS targets tags. Keep the existing class names.
- **Verify:** View-source heading order: h1, then h2, then h3, with no skipped level and nothing before the h1.

### 5. Meta description typos
- **Root cause:** the regex bug above. The data in the DB is fine.
- **Change:**
  - Fix `/s+/` → `/\s+/` in all 9 routes.
  - Better: move description building into one helper in `src/lib/og.ts`, so it can't drift again.
  - The helper should trim to about 155 characters on a word boundary, with no mid-word cut. The current `.slice(0,300)` is also too long.
  - og:description and twitter:description already come from the same string via `ogMeta`, so they're fixed by the same change.
- **Risk:** Very low.
- **Verify:** View-source on /clubs/fireballs-fc shows "youth soccer club ... players of all levels". Spot-check one trainer page and one tryout page.

### 6. Image alt text
- **Change:**
  - `src/components/photo-grid.tsx`: accept `name`, `city` and `kind` props and build the alt as `"{Club} {city} youth soccer, photo {n}"`. Each image gets a unique alt; no "Club photo 1".
  - Update the callers: about 16 routes pass "Club photo", "Camp photo", and so on.
  - `announcement-section.tsx`: change the alt from `heading || "Announcement"` to `"{Club} announcement: {heading}"`.
  - The stock ECNL `DEFAULT_PHOTOS` on clubs with no photos should get honest alts ("Youth soccer match, stock photo"). Better, stop showing stock photos on real listings.
- **Note:** "what the photo shows" isn't stored anywhere. Real captions would need an optional `photo_captions` field (a **data-model change**, so it moves to Phase 2). Phase 1 uses name, city and index.
- **Risk:** Low.
- **Verify:** View-source: no duplicate or generic alts.

### 7. Homepage title
- **Change:** Add a metadata export to `src/app/page.tsx` with title `Youth Soccer Clubs, Teams, Camps & Trainers | Soccer Near Me` (58 characters). Also shorten the OG/Twitter titles (currently 74 characters).
- **Risk:** Low. A title change can shift rankings briefly.
- **Verify:** View-source `<title>`.

### 8. JSON-LD sitewide
- **Change:**
  - New `src/components/json-ld.tsx` helper.
  - **Homepage:** Organization (name, url, logo, sameAs = real social profiles only) and WebSite (with SearchAction pointing at `/search?q=`).
  - **BreadcrumbList on every page:** build it from the route (Home > Clubs > Fireballs FC) in each detail and index page.
  - **Article on blog posts** (`src/app/blog/[slug]/page.tsx`): headline, image, datePublished, dateModified (needs `updated_at` mapped, see item 9), author.
  - **Remove the Article/FAQPage that is hand-embedded** in the 2027 apps post's HTML, so it isn't duplicated.
  - **Also fix:** the club VideoObject hardcodes `uploadDate: "2024-01-01"` and emits for the default video on clubs with no video of their own. Only emit it for a club's own video.
- **Risk:** Medium. Invalid or misleading schema can cause manual actions, so only use real fields.
- **Verify:** Google Rich Results Test and validator.schema.org on home, one club, one blog post.

### 9. Sitemap
- **Change:**
  - `src/app/sitemap.ts`: make the `getXSlugs` helpers in `src/lib/db.ts` also return `updated_at`, and use it as `lastModified`.
  - Static pages: drop lastmod, or use a fixed date.
  - Rankings: use the date of the rankings data file.
- **Exclusions:** add the thin-content filter from item 12 once it exists. Exclude `/search` (already noindex) and legal pages.
- **/blog vs /blogs:** **not duplicates.** `/blog` is Soccer Near Me's own articles; `/blogs` is a directory of third-party blogs. Keep both. Consider renaming `/blogs` → `/soccer-blogs` later, with a 301.
- **Bigger issue found:** 95% of the sitemap is /rankings pages. Consider splitting into `sitemap-listings.xml` and `sitemap-rankings.xml` (via `generateSitemaps`) so Search Console reports them separately.
- **Also:** `sitemap-video.xml` hardcodes `publication_date` 2024-01-01; use `updated_at`.
- **robots.ts:** disallow `/api/`, `/admin`, `/dashboard`.
- **Risk:** Low.
- **Verify:** Fetch `/sitemap.xml`: lastmod dates vary. Submit in Search Console and watch "Discovered URLs".

---

## PHASE 2: Strategic work (separate tickets)

### 10. Path-based location pages
- **Route conflict:** `/clubs/nc` would hit `clubs/[slug]` and 404. It could also collide with a club whose slug is "texas".
- **Recommendation:** use a distinct segment: `/clubs/state/nc` and `/clubs/state/nc/cary` (the same for camps, trainers, tryouts). The alternative is a resolver inside `[slug]` that checks a state list first; that's riskier.
- **Each page needs:**
  - a unique H1 ("Youth Soccer Clubs in Cary, NC")
  - an intro
  - a server-rendered list of listings
  - breadcrumbs
  - links to neighboring cities
  - a canonical
- **Rollout:** start with NC, SC, VA, GA and TX.
- **Redirects:** 301 `/clubs?state=NC` → `/clubs/state/nc` in `next.config.ts` (a `has: query` redirect). Update footer links in `src/app/layout.tsx` (lines 237-246).
- **Data:** city and state are free text. "Neighboring cities" needs a city list per state, or lat/lng (none exists). That's a **data-model change**, or a static city table.
- **Thin pages:** pages with 0-1 listings should be noindexed.
- **Risk:** Medium. This creates many new URLs, so it must avoid thin pages.
- **Verify:** URL Inspection on 3 city pages. Watch Coverage for "Crawled - not indexed".

### 11. Listing schema
- **Clubs:** SportsClub (name, address from the city/state/address fields, url, sameAs from social_media, logo).
  - **No geo:** there's no lat/lng column. Leave geo out, or add geocoding (a **data-model change**).
- **Camps, tryouts and tournaments:** Event.
  - **Blocker:** `dates` is free text ("June 15-19"). Event needs ISO startDate, so this needs **structured start_date/end_date columns** (a data-model change) or a careful parser. Skip Event for any listing whose date doesn't parse; don't invent data.
- **Risk:** Medium.
- **Verify:** Rich Results Test (Event shows warnings if required fields are missing).

### 12. Thin-content rule
- **Rule:**
  - description of at least 100 words (HTML stripped)
  - city and state present
  - age_groups present
  - at least one contact field (website, email or phone)
  - fees, where the table has a price column
- **Below the rule:** `robots: noindex, follow` in `generateMetadata`, and filtered out of the sitemap query.
- **Data:** none needed. It's computed on read. An optional `is_indexable` column can cache it.
- **Before shipping:** count how many approved listings fail the rule. If most do, de-indexing them all at once is a large traffic change, so phase it in.
- **Risk:** Medium-high, for that reason.
- **Verify:** A noindex meta tag on one failing page; sitemap counts before and after.

### 13. Social link validation
- **Change:**
  - In `buildSocialMedia` (`src/lib/db.ts` lines 2301-2304) and the `POST`/`PUT`/`PATCH` listing APIs: normalize to `https://`, check the host matches the field (instagram.com for Instagram), and reject anything else.
  - Fix raw `href` rendering on the club page (lines 189 and 194), so "instagram.com/x" doesn't become a relative link.
  - Flag existing mismatches (handle vs club name) in an admin report instead of auto-changing them.
- **Note:** there is no "claim" API (ownership is `user_id`), so validation goes on save.
- **Risk:** Low.
- **Verify:** Unit test the normalizer; check the admin report.

### 14. Internal linking
- **Related listings:** a new `RelatedListings` component on detail pages: same city, then same state, 4-6 cards. `ListingCard` is already imported but unused on the club page.
- **Blog to location pages:** add links from blog posts to location pages once item 10 exists.
- **Footer:** expand state links from 5 to the top 10-15 states by listing count. Change them to path URLs after item 10.
- **Featured Articles:** the 2 random posts on every club page change hourly. Make the choice deterministic (category or state match), so links are stable.
- **Risk:** Low.
- **Verify:** Count internal links per page (Screaming Frog or a crawl script).

### 15. Blog freshness
- **"Last updated" date:**
  - Map `updated_at` into `BlogPost` (`src/lib/types.ts` line 295 and `mapBlogPost`, `db.ts` line 906).
  - Show "Updated {date}" when it differs from the published date.
  - Use it for Article `dateModified`.
- **The "-2027" slug:** `best-soccer-training-apps-for-kids-2027` (title "(2027)", dated Dec 8, 2026). It's pinned on every club page.
  - The year in the slug will date the page. Option: 301 to `/blog/best-soccer-training-apps-for-kids` and keep the year in the title only.
  - **Redirect needed:** old → new slug in `next.config.ts`, and update `PINNED_SLUG` in `featured-articles.tsx`.
  - Needs Neil's OK, because it changes a URL.
- **Risk:** Low, if the redirect is in place.
- **Verify:** `curl -I` the old slug returns 308/301 to the new one.

---

## Data-model changes (all Phase 2)
- lat/lng (or a city table) for neighboring cities and SportsClub geo
- structured `start_date`/`end_date` for Event schema
- optional `photo_captions`
- optional `is_indexable` cache column

## Needs Neil
- intro copy approval (item 3)
- OK on the Vercel host redirect (item 2)
- OK on renaming the 2027 slug (item 15)
- decision on how fast to apply the thin-content noindex (item 12)
