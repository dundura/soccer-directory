// Girls Academy club profile pages (Neil 2026-12-24): myguestplayers.com/girls-academy/<club>, one per
// GA member club, built from the GA pillar research (src/data/ga-profiles). Same layout as the ECNL
// club profiles: hero with the club search, rank and stats, a "where" map, guest-play guidance, links
// (pillar, Soccer Near Me, the club's ECNL pages) and a call to action.
import { Fragment } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BestFit } from "@/components/best-fit/best-fit";
import { BestFitCard } from "@/components/best-fit/best-fit-card";
import { EcnlClubHero } from "@/components/blog/ecnl-club-hero";
import { EcnlSearch } from "@/components/blog/ecnl-search";
import { ClubCrest } from "@/components/blog/club-crest";
import {
  GA_ART, GA_CREST_BASE, GA_LABEL, GA_NO_CREST, GA_PILLAR, gaCrest, GA_RANKING_ID, GA_RANKINGS_DATE, gaConfId, gaEcnlLinks, gaPlace, gaProfile,
  gaProfilePath, gaProfiles, gaSearchClubs, gaState, type GaProfile,
} from "@/data/ga-profiles";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import "@/components/blog/blog-article.css";
import "@/components/blog/ecnl-club.css";

export const dynamicParams = false;
type Props = { params: Promise<{ club: string }> };

export function generateStaticParams() {
  return gaProfiles().map((c) => ({ club: c.slug }));
}

const COMPARE = "/blog/ga-vs-aspire-vs-ecnl-guest-play-2026-27";
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function describe(c: GaProfile, total: number) {
  const place = gaPlace(c);
  return `${c.n} is #${c.r} of ${total} in our 2026-27 Girls Academy clubs ranking${place ? `, based in ${place}` : ""}, ${c.c} conference. National titles, playoff runs, ranked teams and guest play.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { club: slug } = await params;
  const c = gaProfile(slug);
  if (!c) return {};
  const total = gaProfiles().length;
  const url = `${MGP_ORIGIN}${gaProfilePath(c.slug)}`;
  const title = `${c.n} Girls Academy: Rank #${c.r}, Stats & Guest Play 2026-27 | MyGuestPlayers`;
  const place = gaPlace(c);
  const description = `${c.n} GA${place ? ` (${place})` : ""}: #${c.r} of ${total} Girls Academy clubs, ${c.c} conference. ${plural(c.nt, "national title")}, ${plural(c.t25, "top-25 team")}. Guest play tips.`;
  const image = { url: `${url}/card`, width: 1200, height: 630, alt: `${c.n} Girls Academy 2026-27` };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function GaClubProfilePage({ params }: Props) {
  const { club: slug } = await params;
  const c = gaProfile(slug);
  if (!c) notFound();
  const all = gaProfiles();
  const total = all.length;
  const place = gaPlace(c);
  const state = gaState(c);
  const url = `${MGP_ORIGIN}${gaProfilePath(c.slug)}`;
  const pillar = `/blog/${GA_PILLAR}`;
  const ecnl = gaEcnlLinks(c);
  const mates = all.filter((m) => m.slug !== c.slug && m.c === c.c);
  const sameState = state ? all.filter((m) => m.slug !== c.slug && gaState(m) === state && m.c !== c.c) : [];
  const line = [`#${c.r} of ${total}`, place, `${c.c} conference`].filter(Boolean).join(" · ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SportsOrganization",
        "@id": `${url}#club`,
        name: `${c.n} Girls Academy`,
        alternateName: c.n,
        sport: "Soccer",
        url,
        ...(place ? { address: { "@type": "PostalAddress", addressLocality: place.replace(/, [A-Z]{2}$/, ""), addressRegion: state, addressCountry: "US" } } : {}),
        ...(gaCrest(c.slug) ? { logo: gaCrest(c.slug) } : {}),
        ...(c.site ? { sameAs: [c.site] } : {}),
        memberOf: { "@type": "SportsOrganization", name: `Girls Academy (GA), ${c.c} conference`, url: "https://girlsacademyleague.com" },
      },
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${c.n} Girls Academy: rank, stats and guest play 2026-27`,
        description: describe(c, total),
        about: { "@id": `${url}#club` },
        isPartOf: { "@type": "WebSite", name: "MyGuestPlayers", url: MGP_ORIGIN },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MyGuestPlayers", item: MGP_ORIGIN },
          { "@type": "ListItem", position: 2, name: "Girls Academy clubs ranking", item: `${MGP_ORIGIN}${pillar}` },
          { "@type": "ListItem", position: 3, name: c.n, item: url },
        ],
      },
    ],
  };

  return (
    <MgpPage bare>
      <BestFit guide="ga" defaultG="girls" from={`/girls-academy/${c.slug}`} />
      <div className="bl bl-mgp">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <EcnlClubHero variant="wide" side="girls" kicker={GA_LABEL} overlay name={c.n} line={line} art={GA_ART.generic} alt={`${c.n} Girls Academy 2026-27`} badge={<ClubCrest src={gaCrest(c.slug)} name={c.n} size={96} />}>
          <EcnlSearch clubs={gaSearchClubs()} rankingId={GA_RANKING_ID} label={GA_LABEL} side="girls" pillarHref={pillar} hrefBase="/girls-academy" crestBase={GA_CREST_BASE} noCrest={GA_NO_CREST} />
        </EcnlClubHero>

        <div className="ecp-wrap">
          <nav className="ecp-crumbs" aria-label="Breadcrumb">
            <a href="/">MyGuestPlayers</a><span aria-hidden="true">/</span>
            <a href={pillar}>Girls Academy clubs</a><span aria-hidden="true">/</span>
            <span>{c.n}</span>
          </nav>
          <h1 className="ecp-h1">{c.n} Girls Academy: rank, stats and guest play</h1>
          <p className="ecp-dek">
            #{c.r} of {total} in our 2026-27 <a href={pillar}>Girls Academy clubs ranking</a>.{" "}
            {place ? <>Based in {place}, in the {c.c} conference.</> : <>Plays in the {c.c} conference.</>}
          </p>
          {c.note && <p className="ecp-note"><strong>Good to know:</strong> {c.note}</p>}

          <div className="ecp-grid">
            <div className="ecp-main">
              <BestFitCard guide="ga" />
              <h2 className="ecp-h2">Where does {c.n} rank?</h2>
              <ul className="ecp-stats">
                <li className="ecp-rank"><b>#{c.r}</b><span>of {total} GA clubs</span></li>
                <li><b>{c.nt}</b><span>National titles</span></li>
                <li><b>{c.nf}</b><span>National finals</span></li>
                <li><b>{c.cct}</b><span>Champions Cup titles</span></li>
                <li><b>{c.t25}</b><span>Top-25 teams now</span></li>
                <li><b>{c.tr}</b><span>Ranked GA teams now</span></li>
              </ul>
              <p className="ecp-note">
                National titles and finals: GA National Championship games, 2020-21 to 2025-26. Champions Cup titles: GA Champions Cup and its 2021-22 forerunner, the Champions League. All from published results.
                Top-25 and ranked teams: this club&apos;s GA teams in the Soccer Near Me national rankings ({GA_RANKINGS_DATE}).{" "}
                <a href={`${pillar}#how-we-rank`}>How we rank</a>.
              </p>

              {c.g && (
                <div className="ecp-guide">
                  <p>Tryouts, cost, teams and college: read the full {c.n} Girls Academy guide.</p>
                  <a href={`/blog/${c.g}`}>Club guide ›</a>
                </div>
              )}

              <h2 className="ecp-h2">{c.n} at a glance</h2>
              <dl className="ecp-facts">
                <dt>Location</dt><dd>{place || "Not listed"}</dd>
                <dt>Conference</dt><dd><a href={`${pillar}#${gaConfId(c.c)}`}>{c.c}</a></dd>
                <dt>GA Aspire teams</dt><dd>{c.asp === true ? "Yes, the club also has Aspire (GA's second tier) teams" : c.asp === false ? "Not listed" : "Not published"}</dd>
                {ecnl.map((e) => (<Fragment key={e.href}><dt>ECNL</dt><dd><a href={e.href}>{e.label} ›</a></dd></Fragment>))}
                {c.site && (<><dt>Official site</dt><dd><a href={c.site} rel="nofollow noopener" target="_blank">{c.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></>)}
              </dl>

              <h2 className="ecp-h2">Can your daughter guest play for {c.n}?</h2>
              <p>Not just anywhere. GA sets its own roster rules for league games and GA events, so don&apos;t assume a guest can play in them. Ask the club director and check the current GA rules first.</p>
              <p>Most guest spots come at outside tournaments, college showcases that allow guests, all-star teams and trips. A team that&apos;s short for a weekend may ask a player from another club to fill in. Read <a href={COMPARE}>Girls Academy vs Aspire vs ECNL</a> for how the levels fit together.</p>
              <p>Guest play can&apos;t get your daughter onto a GA team by itself. What it can do is put her in front of more coaches.</p>
              <ul>
                <li><strong>Can do:</strong> let her play a higher level for a weekend, show a coach what she can do and build game film.</li>
                <li><strong>Can&apos;t do:</strong> replace the club&apos;s tryouts, or count as one unless the club says so.</li>
                <li><strong>Before saying yes, ask:</strong> which team and level (GA, Aspire or another league), the full cost, and what role they see for her.</li>
              </ul>
              <p><a href="/guest-play/posts/new?kind=player">Post a free guest player profile</a> so coaches can find your daughter, or <a href="/browse">browse teams looking for guest players</a>.</p>

              {mates.length > 0 && (
                <>
                  <h2 className="ecp-h2">Other GA clubs in the {c.c} conference</h2>
                  <ul className="ecp-list">
                    {mates.map((m) => (
                      <li key={m.slug}><a className="ga-li" href={gaProfilePath(m.slug)}><ClubCrest src={gaCrest(m.slug)} name={m.n} size={24} />{m.n}</a> <small>#{m.r}{gaPlace(m) ? ` · ${gaPlace(m)}` : ""}</small></li>
                    ))}
                  </ul>
                </>
              )}
              {sameState.length > 0 && (
                <>
                  <h2 className="ecp-h2">More GA clubs in {state}</h2>
                  <ul className="ecp-list">
                    {sameState.map((m) => (
                      <li key={m.slug}><a className="ga-li" href={gaProfilePath(m.slug)}><ClubCrest src={gaCrest(m.slug)} name={m.n} size={24} />{m.n}</a> <small>#{m.r} · {m.c}</small></li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <aside className="ecp-side">
              <section className="ecp-card" aria-labelledby="ecp-where">
                <h2 id="ecp-where">Where is {c.n}?</h2>
                <p>{place || "Location not listed"} · {c.c}</p>
                <div className="ecp-map" role="img" aria-label={`US map: ${c.n}${place ? ` in ${place}` : ""} among the ${total} Girls Academy clubs`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/ecnl-map/us-states.svg" alt="" width={975} height={610} loading="lazy" decoding="async" />
                  {all.filter((m) => m.slug !== c.slug).map((m) => (
                    <i key={m.slug} className={m.c === c.c ? "ecp-mate" : undefined} style={{ left: `${(m.x / 975) * 100}%`, top: `${(m.y / 610) * 100}%` }} />
                  ))}
                  <i className="ecp-me" style={{ left: `${(c.x / 975) * 100}%`, top: `${(c.y / 610) * 100}%` }} />
                </div>
                <p className="ecp-key">
                  <span><i className="ecp-me" />{c.n}</span>
                  <span><i />{c.c} conference</span>
                </p>
                <p><a href={`${pillar}#em-title`}>Open the full Girls Academy map ›</a></p>
              </section>

              <section className="ecp-card" aria-labelledby="ecp-links">
                <h2 id="ecp-links">Links</h2>
                <ul className="ecp-links">
                  <li><a href={pillar}>All {total} Girls Academy clubs, ranked</a></li>
                  {c.g && <li><a href={`/blog/${c.g}`}>{c.n} Girls Academy guide</a></li>}
                  {c.snm && <li><a href={c.snm}>{c.snl || "Soccer Near Me"}</a></li>}
                  {ecnl.map((e) => <li key={e.href}><a href={e.href}>{e.label}</a></li>)}
                  <li><a href={COMPARE}>Girls Academy vs Aspire vs ECNL</a></li>
                </ul>
              </section>

              <section className="ecp-cta" aria-labelledby="ecp-cta">
                <h2 id="ecp-cta">Find your next game</h2>
                <p>Players post a free profile. Coaches post open guest spots.</p>
                <div className="ecp-btns">
                  <a className="ecp-red" href="/guest-play/posts/new?kind=player">Post a guest player profile</a>
                  <a className="ecp-ghost" href="/guest-play/posts/new?kind=team">Post a team listing</a>
                  <a className="ecp-ghost" href="/browse">Browse guest player listings</a>
                </div>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </MgpPage>
  );
}
