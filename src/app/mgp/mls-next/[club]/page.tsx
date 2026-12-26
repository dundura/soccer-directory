// Independent MLS NEXT academy profile pages (Neil 2026-12-24): myguestplayers.com/mls-next/<club>, one
// per ranked independent Homegrown Division club, built from the pillar data (src/data/mlsnext-independent).
// Same layout as the ECNL club profiles: hero with the club search, rank and stats, a "where" map,
// guest-play guidance and links to the pillar, the club guide (top 10), Soccer Near Me and the club site.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BestFit } from "@/components/best-fit/best-fit";
import { BestFitCard } from "@/components/best-fit/best-fit-card";
import { IndepSearch } from "@/components/blog/indep-search";
import { IndepCrest as ClubCrest } from "@/components/blog/indep-crest";
import {
  INDEP_CLUBS, INDEP_HERO_BG, INDEP_PILLAR_SLUG, INDEP_RANKING_ID, indepArt, indepCrest, indepProfile, indepProfilePath, type IndepClub,
} from "@/data/mlsnext-independent";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { ogCardUrl } from "@/lib/og";
import "@/components/blog/blog-article.css";
import "@/components/blog/ecnl-club.css";
import "@/components/blog/academy-search.css";

export const dynamicParams = false;
type Props = { params: Promise<{ club: string }> };
const SNM = "https://myguestplayers.com";
const PILLAR = `/blog/${INDEP_PILLAR_SLUG}`;

export function generateStaticParams() {
  return INDEP_CLUBS.map((c) => ({ club: c.slug }));
}

const total = INDEP_CLUBS.length;
const city = (c: IndepClub) => c.l.replace(/, [A-Z]{2}$/, "");
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

function summary(c: IndepClub) {
  return `${c.n} (${c.l}) is #${c.r} of ${total} independent MLS NEXT Homegrown Division academies in our 2026-27 ranking: ${plural(c.t25, "team")} in the national top 25, ${plural(c.cf, "MLS NEXT Cup final")} since 2024. Tryouts, pro pathway and guest play.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { club: slug } = await params;
  const c = indepProfile(slug);
  if (!c) return {};
  const url = `${MGP_ORIGIN}${indepProfilePath(c.slug)}`;
  const title = `${c.n} MLS NEXT: Rank #${c.r}, Stats & Guest Play 2026-27 | MyGuestPlayers`;
  const description = summary(c);
  // Share card: the club's own guide art for the top 10, a card with the club's name for everyone else.
  const own = c.g && indepArt(c.g)?.social;
  const image = { url: own ? `${MGP_ORIGIN}${own}` : ogCardUrl("mls-next", c.n, `Rank #${c.r}`), width: 1200, height: 630, alt: `${c.n} MLS NEXT academy 2026-27` };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function IndepClubPage({ params }: Props) {
  const { club: slug } = await params;
  const c = indepProfile(slug);
  if (!c) notFound();
  const url = `${MGP_ORIGIN}${indepProfilePath(c.slug)}`;
  const sameState = INDEP_CLUBS.filter((m) => m.slug !== c.slug && m.st === c.st);
  const placed = (m: IndepClub): m is IndepClub & { x: number; y: number } => m.x != null && m.y != null;
  const near = !placed(c) ? [] : INDEP_CLUBS.filter((m) => m.slug !== c.slug && m.st !== c.st).filter(placed)
    .map((m) => ({ m, d: Math.hypot(m.x - (c.x as number), m.y - (c.y as number)) }))
    .sort((a, b) => a.d - b.d).slice(0, 6).map((x) => x.m);
  const line = [`#${c.r} of ${total} independent academies`, c.l].join(" · ");
  const pros = c.pro ? c.pro.split(/;\s*/).filter(Boolean) : [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SportsOrganization",
        "@id": `${url}#club`,
        name: c.n,
        sport: "Soccer",
        url,
        address: { "@type": "PostalAddress", ...(c.l.includes(",") ? { addressLocality: city(c) } : {}), addressRegion: c.st, addressCountry: "US" },
        ...(c.site ? { sameAs: [c.site] } : {}),
        ...(c.founded ? { foundingDate: c.founded } : {}),
        ...(indepCrest(c.slug) ? { logo: `${MGP_ORIGIN}${indepCrest(c.slug)}` } : {}),
        memberOf: { "@type": "SportsOrganization", name: "MLS NEXT Allstate Homegrown Division" },
      },
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${c.n} MLS NEXT: rank, stats and guest play 2026-27`,
        description: summary(c),
        about: { "@id": `${url}#club` },
        isPartOf: { "@type": "WebSite", name: "MyGuestPlayers", url: MGP_ORIGIN },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MyGuestPlayers", item: MGP_ORIGIN },
          { "@type": "ListItem", position: 2, name: "Best independent MLS NEXT academies", item: `${MGP_ORIGIN}${PILLAR}` },
          { "@type": "ListItem", position: 3, name: c.n, item: url },
        ],
      },
    ],
  };

  return (
    <MgpPage bare>
      <BestFit guide="indep" defaultG="boys" from={`/mls-next/${c.slug}`} />
      <div className="bl bl-mgp">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="ech-hero" aria-label={`${c.n} MLS NEXT`}>
          <div className="ech-top">
            <div className="ech-bg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={INDEP_HERO_BG.wide} alt="" width={1920} height={700} fetchPriority="high" decoding="async" />
            </div>
            <div className="ech-in">
              <ClubCrest src={indepCrest(c.slug)} name={c.n} size={88} className="ech-crest" eager />
              <p className="ech-kicker">Independent MLS NEXT · 2026–27</p>
              <p className={`ech-name${c.n.length > 26 ? " ech-xl" : c.n.length > 17 ? " ech-l" : ""}`}>{c.n}<span>.</span></p>
              <p className="ech-line">{line}</p>
              <IndepSearch current={c.slug} />
            </div>
          </div>
        </section>

        <div className="ecp-wrap">
          <nav className="ecp-crumbs" aria-label="Breadcrumb">
            <a href="/">MyGuestPlayers</a><span aria-hidden="true">/</span>
            <a href={PILLAR}>Independent MLS NEXT academies</a><span aria-hidden="true">/</span>
            <span>{c.n}</span>
          </nav>
          <h1 className="ecp-h1">{c.n} MLS NEXT: rank, stats and guest play</h1>
          <p className="ecp-dek">
            #{c.r} of {total} in our 2026-27 <a href={PILLAR}>ranking of independent MLS NEXT academies</a>. Based in {c.l}
            {c.conf ? <>, in the {c.conf} conference</> : null}. A Homegrown Division club that isn&apos;t run by an MLS or other pro team.
          </p>

          <div className="ecp-grid">
            <div className="ecp-main">
              <BestFitCard guide="indep" g="boys" />
              <h2 className="ecp-h2">Where does {c.n} rank?</h2>
              <ul className="ecp-stats">
                <li className="ecp-rank"><b>#{c.r}</b><span>of {total} independent academies</span></li>
                <li><b>{c.t25}</b><span>Teams in national top 25</span></li>
                <li><b>{c.t100}</b><span>Teams in national top 100</span></li>
                <li><b>{c.best ?? "n/a"}</b><span>Best national rank{c.ba ? ` (${c.ba})` : ""}</span></li>
                <li><b>{c.cf}</b><span>MLS NEXT Cup finals 2024-26</span></li>
                <li><b>{c.ct}</b><span>MLS NEXT Cup titles 2024-26</span></li>
              </ul>
              <p className="ecp-note">
                National ranks: the club&apos;s MLS NEXT teams in the MyGuestPlayers national rankings (all boys age groups U13-U19, Nov 25, 2026). MLS NEXT Cup: finals reached in 2024, 2025 and 2026.{" "}
                <a href={`${PILLAR}#${INDEP_RANKING_ID}`}>How we rank</a>.
              </p>

              {c.g && (
                <div className="ecp-guide">
                  <p>Tryouts, cost, pro pathway and guest play: read the full {c.n} guide.</p>
                  <a href={`/blog/${c.g}`}>Club guide ›</a>
                </div>
              )}

              <h2 className="ecp-h2">{c.n} at a glance</h2>
              <dl className="ecp-facts">
                <dt>Location</dt><dd>{c.l}</dd>
                <dt>Division</dt><dd>MLS NEXT Allstate Homegrown Division{c.ad ? ", plus Academy Division teams" : ""}</dd>
                {c.conf && (<><dt>Conference</dt><dd>{c.conf}</dd></>)}
                {c.founded && (<><dt>Founded</dt><dd>{c.founded}</dd></>)}
                {c.cost && (<><dt>Cost</dt><dd>{c.cost}</dd></>)}
                {c.bt && (<><dt>Best-ranked team</dt><dd>{c.bt}{c.best ? ` (#${c.best} nationally)` : ""}</dd></>)}
                {c.site && (<><dt>Official site</dt><dd><a href={c.site} rel="nofollow noopener" target="_blank">{c.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></>)}
              </dl>

              {(pros.length > 0 || c.note) && (
                <>
                  <h2 className="ecp-h2">Has {c.n} produced pros?</h2>
                  {c.note && <p>{c.note}</p>}
                  {pros.length > 0 && (
                    <ul>
                      {pros.map((p) => <li key={p}>{p}</li>)}
                    </ul>
                  )}
                  <p className="ecp-note">Names come from the club&apos;s own pages, MLS releases and player bios. Some played at the club when they were younger, before moving on.</p>
                </>
              )}

              <h2 className="ecp-h2">Can you guest play for {c.n}?</h2>
              <p>Only by invite. MLS NEXT Homegrown Division rules let each team carry up to four guest players at a time, and each guest can play in up to four regular-season games. Guests must come from outside the Homegrown Division.</p>
              <p>In real life, a guest spot is the club taking a closer look at a player. Read the full <a href="/blog/ecnl-mls-next-guest-player-rules">guest player rules for ECNL and MLS NEXT</a>.</p>
              <ul>
                <li><strong>Can do:</strong> let your son play a higher level, show a coach what he can do and build game film.</li>
                <li><strong>Can&apos;t do:</strong> skip the club&apos;s tryouts, or count as one unless the club says so.</li>
                <li><strong>Before saying yes, ask:</strong> which team and division (Homegrown or Academy), the full cost, and what role they see for him.</li>
              </ul>
              <p><a href="/guest-play/posts/new?kind=player">Post a free guest player profile</a> so coaches can find your son, or <a href="/browse">browse teams looking for guest players</a>.</p>

              {sameState.length > 0 && (
                <>
                  <h2 className="ecp-h2">More independent MLS NEXT academies in {c.st}</h2>
                  <ul className="ecp-list">
                    {sameState.map((m) => (
                      <li key={m.slug}><ClubCrest src={indepCrest(m.slug)} name={m.n} size={24} /><a href={indepProfilePath(m.slug)}>{m.n}</a> <small>#{m.r} · {m.l}</small></li>
                    ))}
                  </ul>
                </>
              )}
              {near.length > 0 && (
                <>
                  <h2 className="ecp-h2">Nearby in other states</h2>
                  <ul className="ecp-list">
                    {near.map((m) => (
                      <li key={m.slug}><ClubCrest src={indepCrest(m.slug)} name={m.n} size={24} /><a href={indepProfilePath(m.slug)}>{m.n}</a> <small>#{m.r} · {m.l}</small></li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <aside className="ecp-side">
              <section className="ecp-card" aria-labelledby="ecp-where">
                <h2 id="ecp-where">Where is {c.n}?</h2>
                <p>{c.l}{placed(c) ? "" : " (city not published, so it isn't on the map)"}</p>
                <div className="ecp-map" role="img" aria-label={`US map: ${c.n} in ${c.l} among the ${total} independent MLS NEXT academies`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/ecnl-map/us-states.svg" alt="" width={975} height={610} loading="lazy" decoding="async" />
                  {INDEP_CLUBS.filter((m) => m.slug !== c.slug).filter(placed).map((m) => (
                    <i key={m.slug} className={m.st === c.st ? "ecp-mate" : undefined} style={{ left: `${(m.x / 975) * 100}%`, top: `${(m.y / 610) * 100}%` }} />
                  ))}
                  {placed(c) && <i className="ecp-me" style={{ left: `${(c.x / 975) * 100}%`, top: `${(c.y / 610) * 100}%` }} />}
                </div>
                <p className="ecp-key">
                  <span><i className="ecp-me" />{c.n}</span>
                  <span><i />Same state</span>
                </p>
                <p><a href={`${PILLAR}#em-title`}>Open the full map ›</a></p>
              </section>

              <section className="ecp-card" aria-labelledby="ecp-links">
                <h2 id="ecp-links">Links</h2>
                <ul className="ecp-links">
                  <li><a href={PILLAR}>All {total} independent academies, ranked</a></li>
                  {c.g && <li><a href={`/blog/${c.g}`}>{c.n} guide</a></li>}
                  {c.snm && <li><a href={`${SNM}/rankings/teams/${c.snm}`}>MyGuestPlayers team ranking</a></li>}
                  <li><a href="/blog/mls-academies-guide-guest-play-2026-27">The 30 MLS club academies, ranked</a></li>
                  <li><a href="/blog/mls-next-homegrown-vs-academy-guest-play-2026-27">MLS NEXT explained: Homegrown vs Academy</a></li>
                </ul>
              </section>

              {c.src && c.src.length > 0 && (
                <section className="ecp-card" aria-labelledby="ecp-src">
                  <h2 id="ecp-src">Sources</h2>
                  <ul className="ecp-links">
                    {c.src.map((s) => <li key={s.url}><a href={s.url} rel="nofollow noopener" target="_blank">{s.label}</a></li>)}
                  </ul>
                </section>
              )}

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
