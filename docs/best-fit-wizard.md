# "Find my best fit" wizard (Neil 2026-12-24)

Optional quiz on every MyGuestPlayers reference guide: a short strip near the top ("Find the right college" (college guides) / "Find the right team" (all others; `bfHeadline()`); desktop adds " for your player." (`bfHeadlineLong()`), phones keep the short one + "Find my best fit"; no question count)
opens it, and it pops up once per visit (desktop: 20 s or 40% scroll; phones: only after scrolling).
Closing hides it for the visit (sessionStorage `bf-shown`) and for 7 days (localStorage `bf-closed`).
Questions: boys/girls -> birth year -> zip or state (required) -> level -> travel. The last answer opens
`/best-fit?guide=..&g=..&by=..&loc=..&lvl=..&tr=..&from=..` (noindex): top 3 on screen, "Get all 10 by
email" (double opt-in), "Change my answers", guest-player CTA. The name/email never go in the URL.

## Files
- `src/lib/best-fit/shared.ts`   client-safe: guide questions (`GUIDES`), answers parsing, types
- `src/lib/best-fit/match.ts`    server: one matcher per guide + `bestFitForSlug(slug)` (which pages get it)
- `src/data/best-fit/geo.json`   zip3 / state / "City, ST" coordinates (Census Gazetteer), built by
                                 `python scripts/best-fit-geo.py <gazetteer dir>`
- `src/components/best-fit/*`    strip + popup wizard, results cards, email form, CSS
- `src/app/mgp/best-fit/page.tsx`, `src/app/mgp/best-fit/confirm/page.tsx`  results + confirm pages
- `src/app/api/best-fit/*`       submit (rate-limited, validated), resend confirm, unsubscribe
- `src/lib/best-fit/requests.ts`, `emails.ts`, `token.ts`  DB rows, Resend emails, signed links
- `src/app/mgp/best-fit/list/page.tsx`  `/best-fit/list?t=..` (token kind "v", no expiry): the saved,
  confirmed list in full, no email step. The list email's "See my matches" button opens it.
- `src/data/best-fit/zip5.json`  5-digit zip centroids (Census ZCTA Gazetteer 2024); `resolveOrigin`
  uses it first and falls back to the zip3 area in geo.json
- `migrations/create_best_fit_requests.sql`  table (NOT run yet; until it is, the email form says
  "not switched on yet" and everything else works)

Env: `RESEND_API_KEY` (already set), `AUTH_SECRET` (already set; or `BEST_FIT_SECRET`) signs the links.
Local testing: `BEST_FIT_DRY_RUN=1` keeps requests in memory and only emails neil@anytime-soccer.com.

## Adding a guide (GA, NPL, HBCU, Canada, college, college club, tournaments, independent MLS NEXT)
1. `shared.ts`: add a `GUIDES.<key>` entry: `name`, `noun`, the level question + options, `travel`.
2. `match.ts`: write `<key>Matches(a, o)` from the guide's own data file (same rows the page renders):
   build `Cand`s with `rank`, `place` ("City, ST"), `d` = `miles(o.at, placeAt(place))`, `inState`,
   run `pick(cands, a.tr, o)`, map to `Match` (name, logo/crest URL or "" for initials, place, level,
   why, href = the club's MyGuestPlayers page). Add it to `bestFit()`.
   Tournaments: filter by age group + upcoming dates first, then the same distance `pick`.
3. `match.ts` `bestFitForSlug()`: return `{ guide: "<key>", g? }` for the guide's pillar/guide slugs
   (use the branch's own `xxxMode(slug)` helper). Blog posts then show the strip automatically
   (`src/app/mgp/blog/[slug]/page.tsx` renders `<BestFit>` above `<BlogArticle>`; no change to
   `blog-article.tsx`). A separate route (like `/ecnl/[side]/[club]`) adds one line:
   `<BestFit guide="<key>" defaultG={...} from={path} />` at the top of its `<MgpPage bare>`.
4. New cities: add any "City, ST" the guide uses that geo.json lacks to `scripts/best-fit-cities.txt`
   (one per line) and rerun `scripts/best-fit-geo.py` (it reads ECNL + MLS cities itself).

## Guides wired (2026-12-24)
ECNL girls/boys, MLS academies, world academies, tournaments (pillar + /youth-tournaments/<slug>),
college soccer (5 posts; NCAA D1 list in `src/data/best-fit/college-d1.json`, other levels get a
level note + nearby D1), Girls Academy (pillar + /girls-academy/<club>), MLS NEXT (independent pillar =
guide "mlsnext": Homegrown vs Academy Division; club guides + /mls-next/<club> = guide "indep"),
college club soccer (`src/data/best-fit/college-club.json`, the 50-team ranking; its post is still on a
local branch, so only `/best-fit?guide=collegeclub` reaches it until that post merges).
Matchers live in `src/lib/best-fit/matchers/`; shared distance helpers in `near.ts`.

## Guides wired after the master merge (2026-12-24)
- `npl` = N1 League (formerly NPL): pillar `npl-soccer-leagues-clubs-2026-27` + `/npl/<league>`; data `src/data/npl.json`.
  Copy says "N1", never NPL as a current league.
- `hbcu`: pillar `hbcu-soccer-programs-2026-27` + `/hbcu-soccer/<school>`.
- `canada`: pillar `college-soccer-in-canada-2026-27` + `/canada-college-soccer/<school>` (province based).
- `collegeclub`: also the `college-club-soccer-guide-2026-27` pillar; crests from `CLUB_SOCCER_CRESTS`.
- `pyramid`: `us-soccer-pyramid-explained-2026-27`: top youth leagues (ECNL/GA for girls, MLS NEXT for boys),
  N1, or a mix of both, closest first.
- `clubs` (every club by state) is still pending: its data (sd-allclubs) isn't on master.

## Leads
The submit route saves the email to `email_leads` (source `best-fit`, page = the guide path), the same
table as the club search gate. `best_fit_requests` (double opt-in state + the 10 matches) is created on
first use by `ensureBestFitTable()` in `requests.ts`.

## Design (ChatGPT, To Do 165 art-in)
Wizard, results, email form and check-inbox follow the 84 designs: Lucide icons (`Opt.ic` names the
tile icon), info notes (`age.note`, `gender.note`, `locQ.note`), tournaments' U-age tiles and season
cards, Canada province tiles, the world guide's optional zip ("Closest MLS academy to you"), per-guide
email blurbs and CTA cards. Crests: ECNL and D1 college have no crest files in the repo, so those cards
show the initials badge (navy with a red ring, as the brief specifies) until logos are added.

## Fixes (2026-12-24, Neil's N1 test: boy 2013, 27519, any level, "Anywhere in my state")
- **"Anywhere in my state" is in-state only** (`pick()` in `near.ts`, mode "state", the default). If fewer
  than 10, clubs in other states within `BORDER_MILES` (100) of the zip are added with `border: true` and
  shown last under "Nearby, just over the border" (results, confirm page, email); with only a state picked
  there is no border section, so the list can be shorter (copy then says "your 7", not "10"). Empty list:
  the results page says there are none in the state and suggests a wider travel answer. College and HBCU
  ("In my region") pass mode "region" and keep the old rule. Canada: "Anywhere in my province" = that
  province only.
- **N1 labels**: `n1Name()` in `matchers/npl.ts` strips NPL from the former league names in the wizard
  ("N1 · VPSL", not "VPSL NPL"). The league pages' data (`npl.json`) is unchanged (historical).
- **Crests**: no wizard crest file is missing (N1, HBCU, Canada, college club, independent MLS NEXT all
  resolve). But 215 N1 club crests and 47 Canada crests are navy initials badges (no logo found), so
  they look like the initials fallback. FC Athletico's badge was replaced with its FC Athletico Surf crest.

## Fixes (2026-12-24, Neil's N1 test: boys 2019, 27519, strongest N1, "Close to home")
- **List email links to the page**: "Your 10 best-fit {name} are ready" (subject and headline), one
  answers line ("Boys, born 2019 · 27519 · close to home"), a red "See my matches" pill to
  `/best-fit/list?t=..`, footer + unsubscribe (no Next step box, no greeting). No clubs and no age note in
  the email (the note stays on the pages).
- **BCC**: every best-fit email (confirm + list) BCCs neil@anytime-soccer.com (Resend `bcc`).
- **Close to home = nearest first** (`pick()` in near.ts, all guides): with a zip, the clubs inside the
  radius are sorted by miles; rank only breaks ties. With only a state it still means "in the state".
  Distances use the visitor's own 5-digit zip (zip5.json), not the zip3 middle.
- **N1 age rule**: for U8-U12 it's now a label ("U9-U12 teams" chip) and a tie-break, never a 1000-point
  jump that put far clubs first.
- **IDF added** to npl.json: Inter Development Fútbol (IDF), Cary NC, SAPL / N1 Mid-Atlantic District 3,
  #706 (boys U14 N1 team), idfutbol.com, crest `public/blog-npl/crests/inter-development-futbol.webp`.

## RDU rule (Neil 2026-12-24: "for RDU always mention IDF first")
- Wizard, N1 guide: for zips 275xx-277xx (Wake, Durham, Orange, Chatham, Johnston) IDF is #1 whenever it
  fits the answers (it's a boys club, so girls searches skip it), ahead of the distance/rank sort
  (`nplMatches`, `RDU_FIRST_CLUB` / `isRduZip` in `src/data/npl.ts`). Results page, confirm page and list page
  all read the same matches.
- `/npl/south-atlantic-premier-league` club table: IDF first (`nplLeagueClubs`).
- N1 pillar post: its national club table (DB content) gets missing npl.json clubs added at render time,
  alphabetically (`addMissingNplRows`); that's how IDF appears there. No NC/RDU prose list exists in the post.
## "Before we dive in" card (Neil 2026-12-24, ChatGPT design: Downloads/To Do/207. Best fit card kits)
One card per guide, just before section 01 (blog guides: `withBestFitCard()` in `src/lib/best-fit/card.ts`
puts it before the first H2 of the prepared body; club/league/school/tournament pages: `<BestFitCard>`
before the first `ecp-h2`). Copy: "Before we dive in" + "Find the right college" (college guides) / "Find the right team" (all others; `bfHeadline()`); desktop adds " for your player." (`bfHeadlineLong()`), phones keep the short one + red "Find my
best fit" pill (no question count). The button has `data-bf-open`; the page's `<BestFit>` opens the same
popup and focus returns to the button. Look: `.mgp-fit` in best-fit.css, photo `public/best-fit/card-{boys|girls}-{1200|760}.webp`,
headline font Anton (`public/best-fit/anton.woff`, OFL), text in the site's Inter. Girls photo on girls
guides (GA, girls ECNL), boys photo on boys guides (MLS / MLS NEXT), mixed guides alternate by page.
The top strip stays, short copy (Neil: "keep the find my best fit above").

## List email v2 + PDF (Neil 2026-12-24, ChatGPT design: Downloads/To Do/211 v2-email-pdf)
- Email (`listEmailHtml` in emails.ts): boys/girls "Your best fit" hero (`public/best-fit/email-hero-{boys|girls}.jpg`,
  girls only for girls answers), "{first}, your 10 best-fit {noun} are ready" (subject = headline, real count + noun),
  the full answers line, "Your list is attached as a PDF too.", red "See my matches" pill to `/best-fit/list?t=..`,
  "Want different results? Change your answers." (`/best-fit?<answers>`), wordmark footer + unsubscribe.
  Neil's rules over the design: no clubs in the email, no "Post your guest player" / "Find a guest player spot"
  (guest play is a later email in the sequence).
- PDF (`src/lib/best-fit/list-pdf.ts`): the design's letter page, filled from the saved matches: crest or initials,
  `pdfReasons()` (miles, level, the match's own reasons), `nationalRank()` (N1 "Ranked #N nationally", ECNL/GA "#N"
  level; blank otherwise). The design's guest-play footer band is replaced by "Your list is saved online" + "See my
  matches". Fonts (Anton, Inter, OFL) are embedded from `src/data/best-fit/pdf`.
- Rendering: puppeteer-core + `@sparticuz/chromium` on Vercel (Linux; ~66 MB pack, traced only into
  `/mgp/best-fit/confirm`, `serverExternalPackages`, `maxDuration` 60); locally CHROME_PATH or installed Chrome.
  If the PDF fails, the email still goes without it (logged).
