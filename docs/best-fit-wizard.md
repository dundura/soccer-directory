# "Find my best fit" wizard (Neil 2026-12-24)

Optional quiz on every MyGuestPlayers reference guide: a navy strip near the top ("Find my best fit")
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

## Pending guides (data still on local branches)
Their questions are live in `GUIDES` (the wizard opens from `/best-fit?guide=<key>`), and each has a
pure matcher that takes its data as an argument, so nothing breaks before the merge. Until then the
results page says "Your <guide> are coming soon". After the branch merges, register it in `PENDING`
in `match.ts` and map its slugs in `bestFitForSlug()`:

| Guide | Branch / data | Register in `PENDING` | Slugs / route line |
|---|---|---|---|
| `npl` | sd-npl, `src/data/npl.json` | `npl: (a, o) => o && nplMatches(npl, a, o, nplCrest)` | pillar `npl-soccer-leagues-clubs-2026-27`; `/npl/[league]` page: `<BestFit guide="npl" from={`/npl/${slug}`} />` |
| `hbcu` | sd-hbcu, `HBCU_SCHOOLS` in `src/data/hbcu-soccer.ts` | `hbcu: (a, o) => o && hbcuMatches(HBCU_SCHOOLS, a, o, hbcuLogo)` | pillar `hbcu-soccer-programs-2026-27`; `/hbcu-soccer/[school]` |
| `canada` | sd-canada, `CANADA_PROGRAMS` in `src/data/canada-college-data.ts` | `canada: (a) => canadaMatches(CANADA_PROGRAMS, a, canadaLogo, confName)` (province based, no zip) | pillar `college-soccer-in-canada-2026-27`; `/canada-college-soccer/[school]` |
| `clubs` | sd-allclubs, `src/data/state-clubs/<st>.json` | `clubs: (a, o) => o && clubMatches(clubsNear(o.state), a, o)` (visitor's state file + neighbours, each row tagged with `state`) | Soccer Near Me `/youth-soccer-clubs/[state]`: the button must link to `https://myguestplayers.com/best-fit?...` (absolute), so pass a full results URL or render the strip with an absolute `resultsPath` |

`FROM_RE` in `shared.ts` already accepts `/npl/`, `/hbcu-soccer/`, `/canada-college-soccer/` and
`/mls-next/` paths for "Back to the guide". Add any city the new data uses to
`scripts/best-fit-cities.txt` and rerun `scripts/best-fit-geo.py` (430 of the 4,148 cities in the list
are still unplaced: typos and neighbourhood names; those rows fall back to state centroids).

## Design (ChatGPT, To Do 165 art-in)
Wizard, results, email form and check-inbox follow the 84 designs: Lucide icons (`Opt.ic` names the
tile icon), info notes (`age.note`, `gender.note`, `locQ.note`), tournaments' U-age tiles and season
cards, Canada province tiles, the world guide's optional zip ("Closest MLS academy to you"), per-guide
email blurbs and CTA cards. Crests: ECNL and D1 college have no crest files in the repo, so those cards
show the initials badge (navy with a red ring, as the brief specifies) until logos are added.
