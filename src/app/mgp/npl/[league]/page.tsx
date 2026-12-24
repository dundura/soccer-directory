// NPL league pages (Neil 2026-12-24): myguestplayers.com/npl/<league>, one per former US Club Soccer
// National Premier Leagues member league (src/data/npl, from the 150 research CSVs). Hero with the
// league/club search; what happened to the league in 2026-27 (National 1 League), facts, the published
// club list with 2026 NPL Finals results and N1 rankings, guest-play guidance, a map, links and a CTA.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BestFit } from "@/components/best-fit/best-fit";
import { BestFitCard } from "@/components/best-fit/best-fit-card";
import { NplSearch } from "@/components/blog/npl-search";
import { NplCrest } from "@/components/blog/npl-crest";
import {
  NPL_CHECKED, NPL_LEAGUE_BG, NPL_LEAGUES, nplLeagueSocial, NPL_PILLAR_SLUG, SNM_TEAM, nplLeague, nplLeagueClubs, nplLeaguePath,
} from "@/data/npl";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import "@/components/blog/blog-article.css";
import "@/components/blog/ecnl-club.css";
import "@/components/blog/npl.css";

export const dynamicParams = false;
type Props = { params: Promise<{ league: string }> };

export function generateStaticParams() {
  return NPL_LEAGUES.map((l) => ({ league: l.slug }));
}

const PILLAR = `/blog/${NPL_PILLAR_SLUG}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { league } = await params;
  const l = nplLeague(league);
  if (!l) return {};
  const url = `${MGP_ORIGIN}${nplLeaguePath(l.slug)}`;
  const title = `${l.n} (Now N1): Clubs, Results & 2026-27 | MyGuestPlayers`;
  const n1 = l.n1.length ? ` Now ${l.n1.length > 1 ? "N1 districts" : "N1"} ${l.n1.join(", ")}.` : "";
  const description = `${l.n} (${l.region}): ${l.nc ? `${plural(l.nc, "club")} from the league's published list, ` : ""}NPL Finals results and where its teams play in 2026-27.${n1} Guest play tips.`.slice(0, 300);
  const image = { url: `${MGP_ORIGIN}${nplLeagueSocial(l.slug)}`, width: 1200, height: 630, alt: `${l.n} 2026-27` };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function NplLeaguePage({ params }: Props) {
  const { league } = await params;
  const l = nplLeague(league);
  if (!l) notFound();
  const clubs = nplLeagueClubs(l.slug);
  const url = `${MGP_ORIGIN}${nplLeaguePath(l.slug)}`;
  const finalists = clubs.filter((c) => c.ft > 0);
  const titles = clubs.reduce((s, c) => s + c.fw, 0);
  const ranked = clubs.filter((c) => c.r != null).sort((a, b) => (a.r ?? 0) - (b.r ?? 0));
  const others = NPL_LEAGUES.filter((o) => o.slug !== l.slug);
  const line = [l.region, l.bg, l.ages].filter(Boolean).join(" · ");
  const dotted = clubs.filter((c) => c.x != null && c.y != null);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SportsOrganization",
        "@id": `${url}#league`,
        name: l.n,
        alternateName: l.short,
        sport: "Soccer",
        url,
        ...(l.site ? { sameAs: [l.site] } : {}),
        areaServed: l.states || l.region,
        memberOf: { "@type": "SportsOrganization", name: "US Club Soccer National Premier Leagues (NPL), 2011-12 to 2025-26" },
        ...(clubs.length ? { member: clubs.slice(0, 200).map((c) => ({ "@type": "SportsTeam", name: c.n, sport: "Soccer", ...(c.site ? { url: c.site } : {}) })) } : {}),
      },
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${l.n}: clubs, results and 2026-27 status`,
        description: l.about,
        about: { "@id": `${url}#league` },
        isPartOf: { "@type": "WebSite", name: "MyGuestPlayers", url: MGP_ORIGIN },
        dateModified: "2026-12-24",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MyGuestPlayers", item: MGP_ORIGIN },
          { "@type": "ListItem", position: 2, name: "NPL is now N1 (2026-27)", item: `${MGP_ORIGIN}${PILLAR}` },
          { "@type": "ListItem", position: 3, name: l.n, item: url },
        ],
      },
    ],
  };

  return (
    <MgpPage bare>
      <BestFit guide="npl" from={`/npl/${league}`} />
      <div className="bl bl-mgp">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="ech-hero" aria-label={l.n}>
          <div className="ech-top">
            <div className="ech-bg">
              <picture>
                <source media="(max-width: 700px)" srcSet={NPL_LEAGUE_BG.phone} />
                <source srcSet={`${NPL_LEAGUE_BG.w960} 960w, ${NPL_LEAGUE_BG.wide} 1600w`} sizes="100vw" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={NPL_LEAGUE_BG.wide} alt="" width={1600} height={900} fetchPriority="high" decoding="async" />
              </picture>
            </div>
            <div className="ech-in">
              <p className="ech-kicker">Former NPL league · now National 1 (N1)</p>
              <p className={`ech-name${l.short.length > 17 ? " ech-l" : ""}`}>{l.short}<span>.</span></p>
              <p className="ech-line">{line}</p>
              <NplSearch current={l.slug} />
            </div>
          </div>
        </section>

        <div className="ecp-wrap">
          <nav className="ecp-crumbs" aria-label="Breadcrumb">
            <a href="/">MyGuestPlayers</a><span aria-hidden="true">/</span>
            <a href={PILLAR}>NPL to N1</a><span aria-hidden="true">/</span>
            <span>{l.short}</span>
          </nav>
          <div className="ecp-h1row"><NplCrest slug={l.slug} name={l.short} size={64} /><h1 className="ecp-h1">{l.n}: clubs, results and 2026-27 status</h1></div>
          <p className="ecp-dek">{l.about}</p>

          <div className="ecp-grid">
            <div className="ecp-main">
              <BestFitCard guide="npl" path={league} />
              <h2 className="ecp-h2">What happened to {l.short} in 2026-27?</h2>
              <div className="npl-status"><p>{l.status}</p></div>
              <p>
                The NPL ran for 15 seasons and ended with the 2026 NPL Finals in July 2026. For 2026-27, US Club Soccer and US Youth Soccer combined NPL and the
                National League into the <a href="/blog/national-1-league-explained-guest-play-2026-27">National 1 League (N1)</a>.
                {l.n1.length > 0 && <> The N1 {l.n1.length > 1 ? "districts" : "district"} covering this area: <strong>{l.n1.join(", ")}</strong>.</>}
              </p>

              <ul className="ecp-stats">
                <li className="ecp-rank"><b>{l.nc || "n/a"}</b><span>Clubs in the published list</span></li>
                <li><b>{finalists.length}</b><span>Clubs at the 2026 NPL Finals</span></li>
                <li><b>{l.f26 ?? titles}</b><span>2026 NPL titles</span></li>
                <li><b>{ranked.length}</b><span>Clubs with a ranked N1 team</span></li>
              </ul>
              <p className="ecp-note">
                Club list: {l.ls ? `${l.ls} season, ` : ""}from the source below. 2026 NPL Finals: US Club Soccer&apos;s event list and champions archive
                {l.f26 == null ? " (titles matched by club name)" : ""}. N1 ranks: the Soccer Near Me national rankings (National Youth Soccer Rankings data, Nov 25, 2026), every league counted.
              </p>

              <h2 className="ecp-h2">{l.short} at a glance</h2>
              <dl className="ecp-facts">
                <dt>Region</dt><dd>{l.region}</dd>
                {l.states && (<><dt>States</dt><dd>{l.states}</dd></>)}
                {l.bg && (<><dt>Boys / girls</dt><dd>{l.bg}</dd></>)}
                {l.ages && (<><dt>Age groups</dt><dd>{l.ages}</dd></>)}
                {l.div && (<><dt>2026 NPL Finals division</dt><dd>{l.div}</dd></>)}
                <dt>Path to the NPL Finals</dt><dd>{l.path}</dd>
                {l.site && (<><dt>Website</dt><dd><a href={l.site} rel="nofollow noopener" target="_blank">{l.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></>)}
              </dl>

              <h2 className="ecp-h2" id="clubs">{l.short} clubs{l.ls ? ` (${l.ls})` : ""}</h2>
              {clubs.length ? (
                <div className="npl-wrap">
                  <table className="npl-tbl">
                    <thead><tr><th>Club</th><th>Location</th><th>2026 NPL Finals</th><th>Best N1 team (national rank)</th></tr></thead>
                    <tbody>
                      {clubs.map((c) => (
                        <tr key={c.s} id={`c-${c.s}`}>
                          <td><span className="npl-cl"><NplCrest slug={c.s} name={c.n} />{c.site ? <a href={c.site} rel="nofollow noopener" target="_blank">{c.n}</a> : c.n}</span>{c.bg && <><br /><small>{c.bg}</small></>}</td>
                          <td>{c.l || <small>Not published</small>}</td>
                          <td>{c.ft ? `${plural(c.ft, "team")}${c.fw ? `, ${plural(c.fw, "title")}` : ""}` : "–"}</td>
                          <td>{c.r != null && c.rid ? <a href={SNM_TEAM(c.rid)}>#{c.r}</a> : "–"}{c.rd && <><br /><small>{c.rd}{c.rt ? ` · ${c.rt}` : ""}</small></>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>{l.short} didn&apos;t publish a club list we could check. Ask the league or your club which clubs play in your age group.</p>
              )}

              <h2 className="ecp-h2">Can you guest play in {l.short}?</h2>
              <p>League games usually need players carded to the team, and N1 rules are set by each district. Guest spots mostly come at tournaments that allow them, and at summer events when teams run short.</p>
              <ul>
                <li><strong>Check the card:</strong> most US Club Soccer events want a US Club Soccer player card. For 2026-27, N1 says registered players can take part in any US Club Soccer competition.</li>
                <li><strong>Check the event:</strong> every tournament sets its own guest limit. Read the rules before you say yes.</li>
                <li><strong>Ask your coach first:</strong> it keeps everyone on the same page.</li>
              </ul>
              <p><a href="/guest-play/posts/new?kind=player">Post a free guest player profile</a> so coaches can find your child, or <a href="/browse">browse teams looking for guest players</a>.</p>

              <h2 className="ecp-h2">Other former NPL leagues</h2>
              <ul className="ecp-list">
                {others.map((o) => (
                  <li key={o.slug}><span className="npl-cl"><NplCrest slug={o.slug} name={o.short} size={24} /><a href={nplLeaguePath(o.slug)}>{o.n}</a></span> <small>{o.region}</small></li>
                ))}
              </ul>

              <h2 className="ecp-h2">Sources</h2>
              <ul className="npl-src">
                {l.src.map((s) => (
                  <li key={s}><a href={s} rel="nofollow noopener" target="_blank">{s.replace(/^https?:\/\/(www\.)?/, "")}</a></li>
                ))}
              </ul>
              <p className="ecp-note">Checked {NPL_CHECKED}.</p>
            </div>

            <aside className="ecp-side">
              {dotted.length > 0 && (
                <section className="ecp-card" aria-labelledby="ecp-where">
                  <h2 id="ecp-where">Where are the {l.short} clubs?</h2>
                  <p>{plural(dotted.length, "club")} with a published city</p>
                  <div className="ecp-map" role="img" aria-label={`US map: ${dotted.length} ${l.short} clubs`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/ecnl-map/us-states.svg" alt="" width={975} height={610} loading="lazy" decoding="async" />
                    {dotted.map((c) => (
                      <i key={c.s} className={c.ft > 0 ? "ecp-me" : "ecp-mate"} style={{ left: `${((c.x ?? 0) / 975) * 100}%`, top: `${((c.y ?? 0) / 610) * 100}%` }} />
                    ))}
                  </div>
                  <p className="ecp-key">
                    <span><i className="ecp-me" />2026 NPL Finals</span>
                    <span><i className="ecp-mate" />Other clubs</span>
                  </p>
                  <p><a href={`${PILLAR}#em-title`}>Open the full map of former NPL clubs ›</a></p>
                </section>
              )}

              <section className="ecp-card" aria-labelledby="ecp-links">
                <h2 id="ecp-links">Links</h2>
                <ul className="ecp-links">
                  <li><a href={PILLAR}>NPL is now N1: every former NPL league and club</a></li>
                  <li><a href="/blog/us-soccer-pyramid-explained-2026-27">US soccer pyramid explained: youth to pro</a></li>
                  <li><a href="/blog/national-1-league-explained-guest-play-2026-27">National 1 League explained</a></li>
                  <li><a href="/blog/youth-soccer-levels-of-competition-guest-play-2026-27">Youth soccer levels explained</a></li>
                  <li><a href="https://www.soccer-near-me.com/rankings">Soccer Near Me club rankings</a></li>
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
