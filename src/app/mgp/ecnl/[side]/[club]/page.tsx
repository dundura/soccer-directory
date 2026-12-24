// ECNL club profile pages (Neil 2026-12-24): myguestplayers.com/ecnl/<girls|boys>/<club>, one per club
// per side (121 girls + 160 boys), built from the two pillar ranking tables (src/data/ecnl-profiles).
// Hero like the MLS academy guides with the club search; rank, stats, a "where" map, guest-play
// guidance and links to the pillar, the club guide, Soccer Near Me and the club's other side.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BestFit } from "@/components/best-fit/best-fit";
import { BestFitCard } from "@/components/best-fit/best-fit-card";
import { EcnlClubHero } from "@/components/blog/ecnl-club-hero";
import { EcnlSearch } from "@/components/blog/ecnl-search";
import { ECNL } from "@/data/ecnl-clubs";
import {
  ECNL_LABEL, ECNL_PILLAR, ECNL_SIDES, ecnlClubArt, ecnlConferences, ecnlOtherSide, ecnlPlace, ecnlProfile,
  ecnlProfilePath, ecnlProfiles, ecnlState, type EcnlProfile, type EcnlSide,
} from "@/data/ecnl-profiles";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import "@/components/blog/blog-article.css";
import "@/components/blog/ecnl-club.css";

export const dynamicParams = false;
type Props = { params: Promise<{ side: string; club: string }> };

export function generateStaticParams() {
  return ECNL_SIDES.flatMap((side) => ecnlProfiles(side).map((c) => ({ side, club: c.slug })));
}

function load(side: string, slug: string) {
  const club = ecnlProfile(side, slug);
  return club ? { side: side as EcnlSide, club } : null;
}

const kid = (side: EcnlSide) => (side === "girls" ? { child: "daughter", they: "she", them: "her" } : { child: "son", they: "he", them: "him" });
const show = (v: number | null) => (v == null ? "n/a" : String(v));
const confText = (c: EcnlProfile) => ecnlConferences(c).join(" and ");

function describe(side: EcnlSide, c: EcnlProfile) {
  const total = ecnlProfiles(side).length;
  const place = ecnlPlace(c);
  return `${c.n} is #${c.r} of ${total} in our 2026-27 ${ECNL_LABEL[side]} clubs ranking${place ? `, based in ${place}` : ""}, ${ecnlConferences(c).length > 1 ? "conferences" : "conference"}: ${confText(c)}. Titles, Finals trips, playoff berths and guest play.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { side, club: slug } = await params;
  const hit = load(side, slug);
  if (!hit) return {};
  const { club: c } = hit;
  const s = hit.side;
  const url = `${MGP_ORIGIN}${ecnlProfilePath(s, c.slug)}`;
  const title = `${c.n} ${ECNL_LABEL[s]}: Rank #${c.r}, Stats & Guest Play 2026-27 | MyGuestPlayers`;
  const place = ecnlPlace(c);
  const description = `${c.n} ${ECNL_LABEL[s]}${place ? ` (${place})` : ""}: #${c.r} of ${ecnlProfiles(s).length} clubs, ${confText(c)} conference. ${show(c.nt)} national titles, ${show(c.ft)} Finals trips, ${show(c.pb)} playoff berths. Guest play tips.`;
  const art = ecnlClubArt(s, c);
  const image = art
    ? { url: `${MGP_ORIGIN}${art.social}`, width: 1200, height: 630, alt: `${c.n} ${ECNL_LABEL[s]} 2026-27` }
    : { url: `${url}/card`, width: 1200, height: 630, alt: `${c.n} ${ECNL_LABEL[s]} 2026-27` };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function EcnlClubProfilePage({ params }: Props) {
  const { side, club: slug } = await params;
  const hit = load(side, slug);
  if (!hit) notFound();
  const { club: c } = hit;
  const s = hit.side;
  const label = ECNL_LABEL[s];
  const total = ecnlProfiles(s).length;
  const place = ecnlPlace(c);
  const state = ecnlState(c);
  const confs = ecnlConferences(c);
  const k = kid(s);
  const url = `${MGP_ORIGIN}${ecnlProfilePath(s, c.slug)}`;
  const pillar = `/blog/${ECNL_PILLAR[s]}`;
  const other = ecnlOtherSide(s, c.slug);
  const art = ecnlClubArt(s, c);
  const all = ecnlProfiles(s);
  const mates = all.filter((m) => m.slug !== c.slug && ecnlConferences(m).some((x) => confs.includes(x)));
  const sameState = state ? all.filter((m) => m.slug !== c.slug && ecnlState(m) === state && !mates.includes(m)) : [];
  const line = [`#${c.r} of ${total}`, place, `${confText(c)} conference`].filter(Boolean).join(" · ");
  const snmLabel = /club page/i.test(c.snl) ? "Club page on Soccer Near Me" : /RL/.test(c.snl) ? "Soccer Near Me ranking (ECNL RL team)" : "Soccer Near Me team ranking";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SportsOrganization",
        "@id": `${url}#club`,
        name: `${c.n} ${label}`,
        alternateName: c.n,
        sport: "Soccer",
        url,
        ...(art ? { image: `${MGP_ORIGIN}${art.header}` } : {}),
        ...(place ? { address: { "@type": "PostalAddress", addressLocality: place.replace(/, [A-Z]{2}$/, ""), addressRegion: state, addressCountry: "US" } } : {}),
        ...(c.site ? { sameAs: [c.site] } : {}),
        memberOf: { "@type": "SportsOrganization", name: `${label} (Elite Clubs National League), ${confText(c)} conference` },
      },
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${c.n} ${label}: rank, stats and guest play 2026-27`,
        description: describe(s, c),
        about: { "@id": `${url}#club` },
        isPartOf: { "@type": "WebSite", name: "MyGuestPlayers", url: MGP_ORIGIN },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MyGuestPlayers", item: MGP_ORIGIN },
          { "@type": "ListItem", position: 2, name: `${label} clubs ranking`, item: `${MGP_ORIGIN}${pillar}` },
          { "@type": "ListItem", position: 3, name: c.n, item: url },
        ],
      },
    ],
  };

  return (
    <MgpPage bare>
      {/* "Find my best fit" wizard on every reference page (Neil 2026-12-24). */}
      <BestFit guide="ecnl" defaultG={s} from={`/ecnl/${s}/${c.slug}`} />
      <div className="bl bl-mgp">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <EcnlClubHero variant="wide" side={s} name={c.n} line={line} art={art ? art.header : null} alt={`${c.n} ${label} 2026-27`}>
          <EcnlSearch clubs={ECNL[s].clubs} rankingId={ECNL[s].rankingId} label={label} side={s} pillarHref={pillar} />
        </EcnlClubHero>

        <div className="ecp-wrap">
          <nav className="ecp-crumbs" aria-label="Breadcrumb">
            <a href="/">MyGuestPlayers</a><span aria-hidden="true">/</span>
            <a href={pillar}>{label} clubs</a><span aria-hidden="true">/</span>
            <span>{c.n}</span>
          </nav>
          <h1 className="ecp-h1">{c.n} {label}: rank, stats and guest play</h1>
          <p className="ecp-dek">
            #{c.r} of {total} in our 2026-27 <a href={pillar}>{label} clubs ranking</a>.{" "}
            {place ? <>Based in {place}, in the {confText(c)} conference.</> : <>Plays in the {confText(c)} conference.</>}
          </p>

          <div className="ecp-grid">
            <div className="ecp-main">
              <BestFitCard guide="ecnl" g={s} path={c.slug} />
              <h2 className="ecp-h2">Where does {c.n} rank?</h2>
              <ul className="ecp-stats">
                <li className="ecp-rank"><b>#{c.r}</b><span>of {total} {label} clubs</span></li>
                <li><b>{show(c.nt)}</b><span>National titles</span></li>
                <li><b>{show(c.ft)}</b><span>Finals trips</span></li>
                <li><b>{show(c.pb)}</b><span>Playoff berths</span></li>
                <li><b>{show(c.ct)}</b><span>Conference titles</span></li>
                <li><b>{show(c.t25)}</b><span>Top-25 teams now</span></li>
              </ul>
              <p className="ecp-note">
                Published results from the last three seasons (2023-24 to 2025-26). Top-25 teams = ECNL teams in the top 25 of any age group in the Soccer Near Me national rankings (Nov 25, 2026).
                {c.t25 == null && " n/a: the rankings data has no ECNL Northwest girls teams yet."}{" "}
                <a href={`${pillar}#${ECNL[s].rankingId}`}>How we rank</a>.
              </p>

              {c.g && (
                <div className="ecp-guide">
                  <p>Tryouts, cost, teams and college: read the full {c.n} {label} guide.</p>
                  <a href={`/blog/${c.g}`}>Club guide ›</a>
                </div>
              )}

              <h2 className="ecp-h2">{c.n} at a glance</h2>
              <dl className="ecp-facts">
                <dt>Location</dt><dd>{place || "Not listed in ECNL's club finder"}</dd>
                <dt>{confs.length > 1 ? "Conferences" : "Conference"}</dt><dd>{confText(c)}</dd>
                {c.ag && (<><dt>Age groups</dt><dd>{c.ag.replace("-", " to ")}</dd></>)}
                <dt>ECNL Regional League</dt><dd>{c.rl ? "Yes, the club also has ECRL teams" : "Not listed"}</dd>
                {other && (<><dt>{ECNL_LABEL[other.side]}</dt><dd><a href={ecnlProfilePath(other.side, other.club.slug)}>#{other.club.r} of {ecnlProfiles(other.side).length} ›</a></dd></>)}
                {c.site && (<><dt>Official site</dt><dd><a href={c.site} rel="nofollow noopener" target="_blank">{c.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></>)}
              </dl>

              <h2 className="ecp-h2">Can you guest play for {c.n}?</h2>
              <p>Mostly not in ECNL&apos;s own games. ECNL league games and ECNL showcases generally aren&apos;t open to guest players.</p>
              <p>Guest spots usually come at tournaments run by other groups, all-star teams and trips. A team that&apos;s short for a weekend may ask a player from another club to fill in. Read the full <a href="/blog/ecnl-mls-next-guest-player-rules">guest player rules for ECNL and MLS NEXT</a>.</p>
              <p>Guest play can&apos;t get your {k.child} onto an ECNL team by itself. What it can do is put {k.them} in front of more coaches.</p>
              <ul>
                <li><strong>Can do:</strong> let {k.them} play a higher level for a weekend, show a coach what {k.they} can do and build game film.</li>
                <li><strong>Can&apos;t do:</strong> replace the club&apos;s tryouts, or count as one unless the club says so.</li>
                <li><strong>Before saying yes, ask:</strong> which team and age group (ECNL, ECRL or another level), the full cost, and what role they see for {k.them}.</li>
              </ul>
              <p><a href="/guest-play/posts/new?kind=player">Post a free guest player profile</a> so coaches can find your {k.child}, or <a href="/browse">browse teams looking for guest players</a>.</p>

              {mates.length > 0 && (
                <>
                  <h2 className="ecp-h2">Other {label} clubs in the {confText(c)} conference</h2>
                  <ul className="ecp-list">
                    {mates.map((m) => (
                      <li key={m.slug}><a href={ecnlProfilePath(s, m.slug)}>{m.n}</a> <small>#{m.r}{ecnlPlace(m) ? ` · ${ecnlPlace(m)}` : ""}</small></li>
                    ))}
                  </ul>
                </>
              )}
              {sameState.length > 0 && (
                <>
                  <h2 className="ecp-h2">More {label} clubs in {state}</h2>
                  <ul className="ecp-list">
                    {sameState.map((m) => (
                      <li key={m.slug}><a href={ecnlProfilePath(s, m.slug)}>{m.n}</a> <small>#{m.r} · {confText(m)}</small></li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <aside className="ecp-side">
              <section className="ecp-card" aria-labelledby="ecp-where">
                <h2 id="ecp-where">Where is {c.n}?</h2>
                <p>{place || "Location not listed by ECNL"} · {confText(c)}</p>
                <div className="ecp-map" role="img" aria-label={`US map: ${c.n}${place ? ` in ${place}` : ""} among the ${total} ${label} clubs`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/ecnl-map/us-states.svg" alt="" width={975} height={610} loading="lazy" decoding="async" />
                  {all.filter((m) => m.slug !== c.slug).map((m) => (
                    <i key={m.slug} className={mates.includes(m) ? "ecp-mate" : undefined} style={{ left: `${(m.x / 975) * 100}%`, top: `${(m.y / 610) * 100}%` }} />
                  ))}
                  <i className="ecp-me" style={{ left: `${(c.x / 975) * 100}%`, top: `${(c.y / 610) * 100}%` }} />
                </div>
                <p className="ecp-key">
                  <span><i className="ecp-me" />{c.n}</span>
                  <span><i />{confText(c)} conference</span>
                </p>
                <p><a href={`${pillar}#em-title`}>Open the full {label} map ›</a></p>
              </section>

              <section className="ecp-card" aria-labelledby="ecp-links">
                <h2 id="ecp-links">Links</h2>
                <ul className="ecp-links">
                  <li><a href={pillar}>All {total} {label} clubs, ranked</a></li>
                  {c.g && <li><a href={`/blog/${c.g}`}>{c.n} {label} guide</a></li>}
                  {c.snm && <li><a href={c.snm}>{snmLabel}</a></li>}
                  {other && <li><a href={ecnlProfilePath(other.side, other.club.slug)}>{c.n} {ECNL_LABEL[other.side]} profile</a></li>}
                  <li><a href="/blog/ecnl-levels-explained-guest-play-2026-27">ECNL levels explained</a></li>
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
