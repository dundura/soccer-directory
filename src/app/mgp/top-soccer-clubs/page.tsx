// myguestplayers.com/top-soccer-clubs (Neil 2026-12-25): ONE reference page with the top-ranked youth
// clubs in every state, metro regions inside each state, and a short "Around the world" list. The ebook
// emails link here, so keep this URL. Built from public information only (src/lib/top-clubs.ts).
//
// POPUP HOOK: the "development roadmap by age" ebook popup goes on this page later (Neil 2026-12-25).
// Mount it here, next to <TopClubsOpener />. No college popup on this page.
// Each state section has a "Get the <State> guide (free)." button: the Find Your Club popup opens with that state picked,
// and email 1 sends that state's PDF (public/guides/find-your-club/<state>.pdf, scripts/build-state-club-guides.mts).
//
// SIGN-UP WALL (Neil 2026-12-25): each state shows its name, club count, the guide button and its top 3 clubs (crest,
// name, city). Rankings, notes, leagues, the rest of the list and the metro lists show after the Find Your Club sign-up
// once the visitor confirms their email (signed mgp_clubs_confirmed cookie) or is signed in. Locked visitors get none of that in the HTML, so the page reads
// the cookie and renders per request.
import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { TopClubsOpener } from "@/components/mgp/top-clubs-opener";
import { ClubGuideStateButton, SignupWall } from "@/components/mgp/guest-guide";
import { clubWallUnlocked } from "@/lib/mgp-guide/club/wall";
import { clubNote, getTopClubsByState, tableLabel, type StateTop, type TopClub } from "@/lib/top-clubs";
import { loadIndex } from "@/lib/usys-rankings";
import { WORLD_ACADEMIES, worldCrest } from "@/data/world-academies";
import "@/components/mgp/top-clubs.css";


const URL_ = "https://myguestplayers.com/top-soccer-clubs";
const CONTACT = "/contact";
const TITLE = "Top Soccer Clubs by State (2026-27) | MyGuestPlayers";
const DESC =
  "The top-ranked youth soccer clubs in every US state and metro area, from public game results and team rankings. A starting point to help your club search.";
const TWENTY_Q = "https://www.anytime-soccer.com/20-questions-every-parent-should-ask";

const SHARE_IMAGE = "https://myguestplayers.com/blog-headers/soccer-goal-celebration-082.webp";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESC,
  alternates: { canonical: URL_ },
  // The page has no hero photo: its share image is the photo on its card in the Clubs and teams hub.
  openGraph: { title: TITLE, description: DESC, url: URL_, siteName: "MyGuestPlayers", type: "website", images: [{ url: SHARE_IMAGE, width: 1600, height: 900, alt: "Top soccer clubs by state." }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: [SHARE_IMAGE] },
};

// "Around the world" (Neil 2026-12-25): famous youth academies, each line from our world academy data.
// Southampton and Clairefontaine were asked for but have no data or crest in the repo yet.
const WORLD_PICKS = ["ajax", "barcelona", "benfica", "sporting-cp", "real-madrid", "borussia-dortmund", "red-bull-salzburg", "river-plate", "boca-juniors", "santos"];

const FAQ: [string, string][] = [
  ["How do I pick a youth soccer club?", "Start with clubs close to home. Watch a practice, talk to other parents, and ask how the club helps players get better. Pick the club that fits your child, not only the one with the most ranked teams."],
  ["Does a top-ranked club mean better coaching?", "No. This list counts ranked teams from public game results. It does not measure coaching, player development or fit. Visit the club and ask questions."],
  ["When are club soccer tryouts?", "Many clubs hold tryouts in the spring or early summer for the next season. Some clubs add players during the year. Check each club's website and our tryouts page."],
  ["What cost questions should I ask?", "Ask for the full price for the whole year: club fees, uniforms, travel, tournaments and extra training. Ask if there are payment plans or scholarships."],
  ["Why isn't my club on the list?", "We show the top clubs in each state, and many good clubs have no teams in the national rankings. Small clubs can be a great fit. Send us your club's info and we will take a look."],
  ["Can my child try a club before joining?", "Often, yes. Many clubs let a player guest play or train with a team first. Ask the coach, or look for guest play spots on MyGuestPlayers."],
];

const ini = (n: string) => n.replace(/\(.*?\)/g, "").split(/\s+/).filter((w) => /^[A-Za-z0-9]/.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function Crest({ c, size }: { c: { name: string; crest: string }; size: number }) {
  return c.crest ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="tc-crest" src={c.crest} alt="" width={size} height={size} loading="lazy" decoding="async" />
  ) : (
    <span className="tc-crest tc-ini" style={{ width: size, height: size }} aria-hidden="true">{ini(c.name)}</span>
  );
}

/** Each state is its own ranking (Neil 2026-12-25); national ranking info is a callout, only when the club has it. */
const nationally = (c: TopClub) =>
  c.ranked ? `Nationally ranked: ${c.ranked} ${c.ranked === 1 ? "team" : "teams"} · top national team No. ${c.best} (${tableLabel(c.bestTable)})` : "";

/** First data-ranked club, when it clearly has the most ranked teams (no tie). */
function leaderKey(list: TopClub[]): string | null {
  const r = list.filter((c) => !c.localPick && c.ranked > 0);
  return r[0] && (!r[1] || r[0].ranked > r[1].ranked) ? r[0].key : null;
}

function ClubRow({ c, n, note }: { c: TopClub; n: number; note: string }) {
  return (
    <li className={`tc-row${c.localPick ? " tc-pick" : ""}`}>
      <span className="tc-n">{n}</span>
      <Crest c={c} size={44} />
      <div className="tc-body">
        <p className="tc-h">
          <a href={c.href}>{c.name}</a>
          {c.localPick && <span className="tc-badge">Local pick</span>}
        </p>
        <p className="tc-meta">
          {c.city && <span>{c.city}</span>}
          {c.leagues.map((l) => <span key={l} className="tc-lg">{l}</span>)}
        </p>
        {c.ranked > 0 && <p className="tc-stat tc-nat">{nationally(c)}</p>}
        {note && <p className="tc-note">{note}</p>}
        <p className="tc-links">
          {!(c.listed && c.website) && <a href={c.href}>Club page ›</a>}
          {c.tryout && <a href={c.tryout}>Tryouts ›</a>}
          {c.website && <a href={c.website} target="_blank" rel="nofollow noopener">Website ↗</a>}
        </p>
      </div>
    </li>
  );
}

/** Before sign-up: crest, name, city (and IDF's Local pick badge). */
function OpenRow({ c, n }: { c: TopClub; n: number }) {
  return (
    <li className={`tc-row${c.localPick ? " tc-pick" : ""}`}>
      <span className="tc-n">{n}</span>
      <Crest c={c} size={44} />
      <div className="tc-body">
        <p className="tc-h">
          <a href={c.href}>{c.name}</a>
          {c.localPick && <span className="tc-badge">Local pick</span>}
        </p>
        {c.city && <p className="tc-meta"><span>{c.city}</span></p>}
      </div>
    </li>
  );
}

/** Placeholder rows behind the wall (no club data in the HTML). */
const GhostRows = ({ from }: { from: number }) => (
  <ol className="tc-list sw-behind" aria-hidden="true">
    {[0, 1].map((i) => (
      <li key={i} className="tc-row">
        <span className="tc-n">{from + i}</span>
        <span className="tc-crest tc-ini" style={{ width: 44, height: 44 }} />
        <div className="tc-body"><p className="tc-h">Youth Soccer Club</p><p className="tc-meta"><span>City</span><span className="tc-lg">League</span></p><p className="tc-stat tc-nat">Nationally ranked teams</p></div>
      </li>
    ))}
  </ol>
);

const FREE = 3;

function StateSection({ s, unlocked }: { s: StateTop; unlocked: boolean }) {
  const lead = leaderKey(s.clubs);
  const name = s.code === "DC" ? "Washington, DC" : s.name;
  if (!unlocked) {
    return (
      <details className="tc-state" id={s.slug}>
        <summary>
          <h3>{s.name}.</h3>
          <span>{`${s.totalClubs} ${s.totalClubs === 1 ? "club" : "clubs"}`}</span>
        </summary>
        <div className="tc-sbody">
          <p className="tc-guide"><ClubGuideStateButton slug={s.slug} name={name} /></p>
          {s.clubs.length ? (
            <>
              <ol className="tc-list">{s.clubs.slice(0, FREE).map((c, i) => <OpenRow key={c.key} c={c} n={i + 1} />)}</ol>
              {(s.totalClubs > FREE || s.clubs.length > FREE || s.regions.length > 0) && (
                <div className="tc-wall">
                  <GhostRows from={FREE + 1} />
                  <SignupWall total={Math.max(s.totalClubs, s.clubs.length)} noun={`${name} clubs and rankings`} state={s.slug} server />
                </div>
              )}
            </>
          ) : (
            <p className="tc-empty"><a href={`/clubs?state=${s.code}`}>Search clubs in {s.name} ›</a></p>
          )}
          <p className="tc-more"><a href="/tryouts">Find tryouts ›</a> <a href="/browse?tab=teams">Guest play spots ›</a></p>
        </div>
      </details>
    );
  }
  return (
    <details className="tc-state" id={s.slug}>
      <summary>
        <h3>{s.name}.</h3>
        <span>{`${s.totalClubs} ${s.totalClubs === 1 ? "club" : "clubs"}`}</span>
      </summary>
      <div className="tc-sbody">
        {/* Each state has its own free PDF (Neil 2026-12-25): opens the Find Your Club popup with this state picked. */}
        <p className="tc-guide"><ClubGuideStateButton slug={s.slug} name={s.code === "DC" ? "Washington, DC" : s.name} /></p>
        {s.clubs.length ? (
          <>
            <ol className="tc-list">
              {s.clubs.map((c, i) => <ClubRow key={c.key} c={c} n={i + 1} note={i < 3 ? clubNote(c, c.key === lead, s.name) : ""} />)}
            </ol>
            {s.listSources.length > 0 && (
              <p className="tc-more">
                {s.rankedClubs ? "Clubs with no ranking data come after the ranked clubs, " : `No ${s.name} teams are in the national rankings this week, so these clubs are `}
                from {s.listSources.map((x, i) => <span key={x.url}>{i ? " and " : ""}<a href={x.url} target="_blank" rel="nofollow noopener">{x.label}</a></span>)}: league clubs first, then competitive clubs, then A to Z.
              </p>
            )}
            {s.totalClubs > s.clubs.length && (
              <p className="tc-more">Showing the top {s.clubs.length} of {s.totalClubs} clubs. <a href={`/clubs?state=${s.code}`}>See every club in {s.name} ›</a></p>
            )}
          </>
        ) : (
          <p className="tc-empty"><a href={`/clubs?state=${s.code}`}>Search clubs in {s.name} ›</a></p>
        )}
        {s.regions.map((r) => (
          <section key={r.slug} className="tc-region" id={r.anchor} aria-labelledby={`${r.anchor}-h`}>
            <h4 id={`${r.anchor}-h`}>{r.name}.</h4>
            <ol className="tc-mini">
              {r.clubs.map((c, i) => (
                <li key={c.key}>
                  <span className="tc-n">{i + 1}</span>
                  <Crest c={c} size={28} />
                  <a href={c.href}>{c.name}</a>
                  {c.localPick && <span className="tc-badge">Local pick</span>}
                  <small>{[c.city, c.ranked ? `${c.ranked} nationally ranked` : ""].filter(Boolean).join(" · ")}</small>
                </li>
              ))}
            </ol>
            {r.total > r.clubs.length && <p className="tc-more">{r.total} clubs in this area on our list.</p>}
          </section>
        ))}
        <p className="tc-more"><a href="/tryouts">Find tryouts ›</a> <a href="/browse?tab=teams">Guest play spots ›</a></p>
      </div>
    </details>
  );
}

export default async function TopSoccerClubsPage() {
  const [states, idx, unlocked] = await Promise.all([getTopClubsByState(), loadIndex(), clubWallUnlocked()]);
  const teams = Object.values(idx.tables).reduce((a, b) => a + b, 0);
  const updated = idx.updated ? idx.updated.replace(/ at .*$/, "") : "";
  const world = WORLD_PICKS.map((s) => WORLD_ACADEMIES.find((w) => w.slug === `${s}-academy-guide-2026-27`)).filter(Boolean) as typeof WORLD_ACADEMIES;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MyGuestPlayers", item: "https://myguestplayers.com/" },
          { "@type": "ListItem", position: 2, name: "Clubs", item: "https://myguestplayers.com/clubs" },
          { "@type": "ListItem", position: 3, name: "Top soccer clubs by state", item: URL_ },
        ],
      },
      {
        "@type": "ItemList",
        name: "Top-ranked youth soccer clubs by state",
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        numberOfItems: states.filter((s) => s.clubs.length).length,
        itemListElement: states.filter((s) => s.clubs.length).map((s, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "ItemList",
            name: `Top soccer clubs in ${s.name}`,
            url: `${URL_}#${s.slug}`,
            itemListElement: s.clubs.slice(0, unlocked ? 5 : FREE).map((c, j) => ({
              "@type": "ListItem",
              position: j + 1,
              item: { "@type": "SportsOrganization", name: c.name, url: c.href.startsWith("/") ? `https://myguestplayers.com${c.href}` : c.href },
            })),
          },
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
  };

  return (
    <MgpPage bare>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <TopClubsOpener />
      <section className="tc-hero">
        <div className="mg-wrap">
          <nav className="tc-crumbs" aria-label="Breadcrumb">
            <a href="/">MyGuestPlayers</a><span aria-hidden="true">/</span><a href="/clubs">Clubs</a><span aria-hidden="true">/</span><span>Top soccer clubs</span>
          </nav>
          <h1>Top soccer clubs by state.</h1>
          <p className="tc-dek">
            Built from public information, this list is a starting point to help your search. It is not a measure of player development or coaching.
          </p>
          {updated && <p className="tc-date">Rankings dated {updated}. They change every week.</p>}
        </div>
      </section>

      <div className="mg-wrap tc-page">
        <div className="tc-boxes">
          <div className="tc-box">
            <h2>One way to look at clubs.</h2>
            <p>
              This list is built from public information: published game results and team rankings. It is not a measure of player
              development, coaching quality or fit. We may have missed great clubs. A club that is not on this list may be a better
              place for your child.
            </p>
            <p><a href={CONTACT}>See a mistake? Tell us ›</a></p>
          </div>
          <div className="tc-box tc-small">
            <h2>Small clubs can be the better fit.</h2>
            <p>
              This ranking favors big clubs with many teams. Small and local clubs often give more playing time, closer coaching and a
              lower cost. For many players, that is the better fit.
            </p>
            <p><a href={CONTACT}>Small club? Send us your info ›</a> <a href="/get-listed">Get listed ›</a></p>
          </div>
        </div>

        <div className="tc-next">
          <h2>Use this list to start.</h2>
          <ol>
            <li>Find a few clubs near you below.</li>
            <li>Visit a practice and ask questions (see <a href="#find-the-right-club">how to find the right club</a>).</li>
            <li>Try a club first with a <a href="/browse?tab=teams">guest play spot</a>.</li>
            <li>Get your free <a href="/best-fit">best-fit club list</a>.</li>
          </ol>
        </div>

        <nav className="tc-jump" aria-label="Jump to a state">
          <h2>Pick a state.</h2>
          <ul>
            {states.map((s) => (
              <li key={s.code}><a href={`#${s.slug}`}>{s.name}<small>{s.totalClubs}</small></a></li>
            ))}
            <li><a href="#around-the-world">Around the world</a></li>
          </ul>
        </nav>

        <div className="tc-states">
          {states.map((s) => <StateSection key={s.code} s={s} unlocked={unlocked} />)}
        </div>

        <section id="around-the-world" className="tc-sec" aria-labelledby="tc-world">
          <h2 id="tc-world">Around the world.</h2>
          <p>Famous youth academies outside the US. Each line comes from our world academy ranking.</p>
          <ul className="tc-world">
            {world.map((w) => (
              <li key={w.slug}>
                <Crest c={{ name: w.n, crest: worldCrest(w) }} size={40} />
                <div>
                  <a href={`/blog/${w.slug}`}>{w.n}{w.alt ? ` (${w.alt})` : ""}</a>
                  <small>
                    {w.city}, {w.country}. No. {w.r} in our world academy ranking
                    {w.cies ? `; No. ${w.cies} in the CIES training index (Oct 2026)` : ""}.
                  </small>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="find-the-right-club" className="tc-sec" aria-labelledby="tc-find">
          <h2 id="tc-find">How to find the right club.</h2>
          <ol className="tc-steps">
            <li><strong>Make a short list.</strong> Use this page and the <a href="/clubs">club search</a> to find clubs near you.</li>
            <li><strong>Watch a practice and a game.</strong> See how coaches teach and how players are treated.</li>
            <li><strong>Ask the key questions below.</strong> Write down the answers.</li>
            <li><strong>Try it first.</strong> <a href="/browse?tab=teams">Guest play</a> with a team to see if it fits.</li>
            <li><strong>Compare and choose.</strong> Pick the best fit for your child.</li>
          </ol>
          <h3>Key questions to ask a club.</h3>
          <ul className="tc-qs">
            <li>How will you help my child improve, and how will we know it is working?</li>
            <li>What does your club care about most when a game is close?</li>
            <li>How do you decide who gets to play?</li>
            <li>Will my child get to try different positions?</li>
            <li>What will the whole season cost our family?</li>
            <li>How long do coaches stay, and how many players come back each year?</li>
          </ul>
          <p><a className="tc-cta" href={TWENTY_Q}>Get the free guide: 20 Questions to Ask Before Choosing a Club ›</a></p>
        </section>

        <section id="how-we-ranked" className="tc-sec" aria-labelledby="tc-how">
          <h2 id="tc-how">How we ranked the clubs.</h2>
          <p>This list is built from public information: published game results and team rankings. It is not a measure of player development or coaching. This is one way to look at it.</p>
          <ul>
            <li>We start with the <a href="/rankings">national rankings</a>. They rank teams, not clubs: boys and girls, U13 to U19, 12 tables and {teams.toLocaleString()} teams in all.</li>
            <li>Each state is its own ranking: clubs are ranked against the other clubs in that state. When a club also has teams in the national rankings, its card says so.</li>
            <li>We count how many of each club&apos;s teams are in those tables. More ranked teams puts a club higher in its state.</li>
            <li>If clubs tie, the club with the better top team rank goes first. If they still tie, we look at league level: MLS NEXT, then ECNL, then Girls Academy (GA), then National 1 League (N1), then ECNL Regional League (ECNL RL), then other leagues.</li>
            <li>Clubs with no ranked teams come after that, by league level, then A to Z.</li>
            <li>States with few clubs in that data also list clubs from the state soccer association&apos;s member list and the US Club Soccer club directory: league clubs first, then competitive clubs, then A to Z.</li>
            <li>Regions use the city on each team&apos;s ranking page or the club&apos;s page. Some clubs don&apos;t list a city, so they are in their state list but not in a region.</li>
            <li>In North Carolina, IDF is our local pick and is listed first; the rest follow the public-information ranking.</li>
            <li>Big clubs with many teams do well on this list. A small club can still be the best place for your child.</li>
          </ul>
          <p>Rankings from National Youth Soccer Rankings{updated ? `, dated ${updated}` : ""}. <a href={CONTACT}>Send us a correction ›</a></p>
        </section>

        <section id="faq" className="tc-sec" aria-labelledby="tc-faq">
          <h2 id="tc-faq">Questions parents ask.</h2>
          <div className="tc-faq">
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </MgpPage>
  );
}
