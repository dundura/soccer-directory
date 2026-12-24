// Youth soccer tournament pages (Neil 2026-12-24): myguestplayers.com/youth-tournaments/<slug>, one per
// event in the 2026-27 tournaments list (src/data/tournaments.json, every fact sourced in the 147 CSV).
// Same build as the ECNL club profiles: hero with the tournament search, key facts, guest-play tips
// (generic, nothing unverified), nearby and same-month events, links and the guest profile CTA.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BestFit } from "@/components/best-fit/best-fit";
import { BestFitCard } from "@/components/best-fit/best-fit-card";
import { TournamentSearch } from "@/components/blog/tournament-search";
import { TournamentLogo } from "@/components/blog/tournament-logo";
import { TOURNAMENT_TABLE_ID } from "@/components/blog/tournament-hero";
import {
  MONTH_NAMES, TOURNAMENTS, TOURNAMENT_ART, TOURNAMENT_PILLAR_PATH, TOURNAMENT_UPDATED, hasDates, isPast, isUs, whenText,
  nearbyTournaments, sameMonthTournaments, tournament, tournamentLogo, tournamentPath, tournamentPicks, tournamentPlace, typeInfo,
  type Tournament,
} from "@/data/tournaments";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import "@/components/blog/blog-article.css";
import "@/components/blog/ecnl-club.css";
import "@/components/blog/tournament.css";

export const dynamicParams = false;
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return TOURNAMENTS.map((t) => ({ slug: t.s }));
}

/** Short value for the stat tiles: the first token of a long text ("1,956 teams from 78 nations" -> "1,956"). */
const tile = (v: string) => (v.length <= 12 ? v : v.match(/^[^\s(;,]+/)?.[0] ?? v);
const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");
const fmt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function dateLine(t: Tournament): string {
  if (t.ds && t.de && t.de !== t.ds) return `${fmt(t.ds)} to ${fmt(t.de)}`;
  if (t.ds) return fmt(t.ds);
  return t.d;
}

function pageTitle(t: Tournament): string {
  const a = `${t.n} 2026-27: Dates, Ages + Guest Play`;
  if (a.length <= 60) return a;
  const b = `${t.n} 2026-27: Dates + Guest Play`;
  return b.length <= 60 ? b : `${t.n} 2026-27`;
}

function describe(t: Tournament): string {
  const bits = [
    `${t.n}${tournamentPlace(t) ? ` in ${tournamentPlace(t)}` : ""}`,
    hasDates(t) ? `2026-27 dates ${dateLine(t)}` : t.m ? `usually ${t.m}` : "",
    t.ag ? `ages ${t.ag}` : "",
  ].filter(Boolean);
  const s = `${bits.join(", ")}. Key facts, official link and guest play tips.`;
  if (s.length <= 160) return s;
  const s2 = `${bits.slice(0, 2).join(", ")}. Facts and guest play tips.`;
  return s2.length <= 160 ? s2 : `${s2.slice(0, 157)}...`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = tournament(slug);
  if (!t) return {};
  const url = `${MGP_ORIGIN}${tournamentPath(t.s)}`;
  const ttl = `${pageTitle(t)} | MyGuestPlayers`;
  const description = describe(t);
  const image = { url: `${url}/card`, width: 1200, height: 630, alt: `${t.n} 2026-27` };
  return {
    title: { absolute: ttl },
    description,
    alternates: { canonical: url },
    openGraph: { title: ttl, description, url, siteName: "MyGuestPlayers", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title: ttl, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function TournamentPage({ params }: Props) {
  const { slug } = await params;
  const t = tournament(slug);
  if (!t) notFound();
  const url = `${MGP_ORIGIN}${tournamentPath(t.s)}`;
  const place = tournamentPlace(t);
  const info = typeInfo(t);
  const single = t.t;
  const near = nearbyTournaments(t);
  const nearSet = new Set(near.map((x) => x.s));
  const month = sameMonthTournaments(t).filter((x) => !nearSet.has(x.s));
  const us = isUs(t);
  const past = isPast(t);
  const when = hasDates(t) ? dateLine(t) : past ? `Last held ${dateLine(t)}. Next dates not published yet${t.m ? ` (usually ${t.m})` : ""}.` : t.d ? t.d : t.m ? `Usually ${t.m} (2026-27 dates not published yet)` : "Not published yet";
  const line = [place, hasDates(t) ? dateLine(t) : t.m ? `Usually ${t.m}` : "", t.ag].filter(Boolean).join(" · ");
  const cup = t.t === "State cup";
  const intl = t.t === "International tournament";
  const showcase = t.t === "College showcase" || /showcase/i.test(t.f);
  const allDots = TOURNAMENTS.filter((x) => x.x != null && x.y != null);

  const address = { "@type": "PostalAddress", ...(t.c ? { addressLocality: t.c } : {}), ...(t.st ? { addressRegion: t.st } : {}), addressCountry: us ? "US" : t.co };
  const event = hasDates(t)
    ? {
        "@type": "SportsEvent",
        "@id": `${url}#event`,
        name: t.n,
        sport: "Soccer",
        startDate: t.ds,
        endDate: t.de || t.ds,
        eventStatus: "https://schema.org/EventScheduled",
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        location: { "@type": "Place", name: place || t.n, address },
        ...(t.o ? { organizer: { "@type": "Organization", name: t.o, ...(t.url ? { url: t.url } : {}) } } : {}),
        ...(t.url ? { url: t.url } : {}),
        image: [`${url}/card`, ...(tournamentLogo(t.s) ? [`${MGP_ORIGIN}${tournamentLogo(t.s)}`] : [])],
        description: describe(t),
      }
    : null;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      ...(event ? [event] : []),
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${t.n} 2026-27: dates, ages and guest play`,
        description: describe(t),
        dateModified: TOURNAMENT_UPDATED,
        ...(event ? { about: { "@id": `${url}#event` } } : {}),
        isPartOf: { "@type": "WebSite", name: "MyGuestPlayers", url: MGP_ORIGIN },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MyGuestPlayers", item: MGP_ORIGIN },
          { "@type": "ListItem", position: 2, name: "Youth soccer tournaments 2026-27", item: `${MGP_ORIGIN}${TOURNAMENT_PILLAR_PATH}` },
          { "@type": "ListItem", position: 3, name: t.n, item: url },
        ],
      },
    ],
  };

  return (
    <MgpPage bare>
      <BestFit guide="tournaments" from={`/youth-tournaments/${t.s}`} />
      <div className="bl bl-mgp">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="ech-hero" aria-label={t.n}>
          <div className="ech-top">
            <div className="ech-bg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={TOURNAMENT_ART.generic} alt="" width={1600} height={900} fetchPriority="high" decoding="async" />
            </div>
            <div className="ech-in">
              <TournamentLogo src={tournamentLogo(t.s)} name={t.n} size={96} className="tm-herologo" eager />
              <p className="ech-kicker">{single} · 2026–27</p>
              <p className={`ech-name${t.n.length > 26 ? " ech-xl" : t.n.length > 17 ? " ech-l" : ""}`}>{t.n}<span>.</span></p>
              {line && <p className="ech-line">{line}</p>}
              <TournamentSearch rows={tournamentPicks()} tableId={TOURNAMENT_TABLE_ID} pillarHref={TOURNAMENT_PILLAR_PATH} />
            </div>
          </div>
        </section>

        <div className="ecp-wrap">
          <nav className="ecp-crumbs" aria-label="Breadcrumb">
            <a href="/">MyGuestPlayers</a><span aria-hidden="true">/</span>
            <a href={TOURNAMENT_PILLAR_PATH}>Youth soccer tournaments</a><span aria-hidden="true">/</span>
            <span>{t.n}</span>
          </nav>
          <h1 className="ecp-h1">{t.n} 2026-27: dates, ages and guest play</h1>
          <p className="ecp-dek">
            {t.n} is {/^[aeiou]/i.test(single) ? "an" : "a"} {single.toLowerCase()}{place ? ` in ${place}` : ""}
            {t.o && !t.o.toLowerCase().startsWith(t.n.toLowerCase()) ? <>, run by {t.o}</> : null}. It&apos;s one of the events in our <a href={TOURNAMENT_PILLAR_PATH}>2026-27 youth soccer tournaments list</a>.
          </p>

          <div className="ecp-grid">
            <div className="ecp-main">
              <BestFitCard guide="tournaments" path={t.s} />
              <h2 className="ecp-h2">When is {t.n}?</h2>
              <ul className="ecp-stats tm-stats">
                <li className="ecp-rank"><b>{hasDates(t) ? fmt(t.ds).replace(/, \d{4}$/, "") : t.m || "TBA"}</b><span>{hasDates(t) ? `Starts · ${t.ds.slice(0, 4)}` : "Usual month"}</span></li>
                <li><b>{t.ag ? tile(t.ag) : "See site"}</b><span>Age groups</span></li>
                <li><b>{t.tm ? tile(t.tm.replace(/^over\s+([\d,]+)/i, "$1+").replace(/^(about|up to|~)\s*/i, "")) : "n/a"}</b><span>Teams</span></li>
              </ul>
              <p className="ecp-note">
                {hasDates(t)
                  ? <>Dates as published by the organiser. Always confirm on the official site before you book travel.</>
                  : past ? <>The last edition was {dateLine(t)}. The organiser hasn&apos;t posted the next dates yet{t.m ? `; it usually runs ${t.m}` : ""}.</>
                  : <>The organiser hasn&apos;t published exact 2026-27 dates yet{t.mi ? `; it usually runs in ${MONTH_NAMES[t.mi - 1]}` : ""}. Check the official site for updates.</>}
                {" "}Checked {fmt(t.chk || TOURNAMENT_UPDATED)}.
              </p>

              <h2 className="ecp-h2">{t.n} at a glance</h2>
              <dl className="ecp-facts">
                <dt>Type</dt><dd>{t.f && t.f.toLowerCase().includes(t.t.toLowerCase()) ? t.f.charAt(0).toUpperCase() + t.f.slice(1) : `${t.t}${t.f ? ` (${t.f})` : ""}`}</dd>
                {t.o && (<><dt>Organiser</dt><dd>{t.o}</dd></>)}
                <dt>Where</dt><dd>{place || "See the official site"}</dd>
                <dt>When</dt><dd>{when}</dd>
                {t.ag && (<><dt>Ages</dt><dd>{t.ag}</dd></>)}
                {t.g && (<><dt>Gender</dt><dd>{t.g}</dd></>)}
                {t.lv && (<><dt>Level</dt><dd>{t.lv}</dd></>)}
                {t.tm && (<><dt>Teams</dt><dd>{t.tm}</dd></>)}
                <dt>Entry fee</dt><dd>{t.fee || "Not published"}</dd>
                <dt>Guest players</dt><dd>{t.gp ? t.gp.charAt(0).toUpperCase() + t.gp.slice(1) : "Check the rules"}</dd>
                {t.url && (<><dt>Official site</dt><dd><a href={t.url} rel="nofollow noopener" target="_blank">{host(t.url)}</a></dd></>)}
              </dl>
              {t.note && <p>{t.note}</p>}

              <h2 className="ecp-h2">Can you guest play at {t.n}?</h2>
              {/^(yes|allowed)/i.test(t.gp) ? (
                <p>The event rules allow guest players. The exact number per team and the paperwork can change each year, so read the current rules before you agree to anything.</p>
              ) : /^no\b/i.test(t.gp) ? (
                <p>The event rules don&apos;t allow guest players. Your player would need to be properly rostered on the team.</p>
              ) : t.gp && !/check the rules/i.test(t.gp) ? (
                <p>What the published rules say: {t.gp.replace(/\.$/, "")}. Rules can change each year, so read the current version before you agree to anything.</p>
              ) : (
                <p>We couldn&apos;t find a published guest player rule for {t.n}. Check the rules on the official site or ask the tournament director.</p>
              )}
              {cup ? (
                <p>State cups are stricter than most events. Players usually have to be on the team&apos;s official roster before a deadline, so a last-minute guest spot is rare.</p>
              ) : intl ? (
                <p>Teams traveling abroad often fill out the roster with players from other clubs. Ask early: passports, travel forms and the event&apos;s own registration take time.</p>
              ) : showcase ? (
                <p>At college showcases, coaches watch individual players. A guest spot on a strong team can put your player in front of more college coaches, but only if the team actually plays them.</p>
              ) : (
                <p>Big weekend tournaments are where most guest spots come from. Teams lose players to injuries, trips and school events, then look for a guest to fill in.</p>
              )}
              <ul>
                <li><strong>Ask the coach first:</strong> your own club coach should know, and some leagues need a guest or loan form.</li>
                <li><strong>Check the paperwork:</strong> player card, birth certificate or passport, and a medical release.</li>
                <li><strong>Ask about cost:</strong> who pays the team fee share, hotel and travel.</li>
              </ul>
              <p><a href="/guest-play/posts/new?kind=player">Post a free guest player profile</a> so coaches heading to {t.n} can find your player, or <a href="/browse">browse teams looking for guest players</a>.</p>

              {near.length > 0 && (
                <>
                  <h2 className="ecp-h2">Tournaments near {t.c || t.n}</h2>
                  <ul className="ecp-list">
                    {near.map((x) => (
                      <li key={x.s} className="tm-li"><TournamentLogo src={tournamentLogo(x.s)} name={x.n} size={28} /><a href={tournamentPath(x.s)}>{x.n}</a> <small>{[tournamentPlace(x), x.m].filter(Boolean).join(" · ")}</small></li>
                    ))}
                  </ul>
                </>
              )}
              {month.length > 0 && (
                <>
                  <h2 className="ecp-h2">More tournaments in {MONTH_NAMES[t.mi - 1]}</h2>
                  <ul className="ecp-list">
                    {month.map((x) => (
                      <li key={x.s} className="tm-li"><TournamentLogo src={tournamentLogo(x.s)} name={x.n} size={28} /><a href={tournamentPath(x.s)}>{x.n}</a> <small>{tournamentPlace(x)}</small></li>
                    ))}
                  </ul>
                </>
              )}
              {(t.src || t.url) && (
                <p className="ecp-note">Source: <a href={t.src || t.url} rel="nofollow noopener" target="_blank">{host(t.src || t.url)}</a>. We list a fact only when the organiser publishes it.</p>
              )}
            </div>

            <aside className="ecp-side">
              <section className="ecp-card" aria-labelledby="tp-where">
                <h2 id="tp-where">Where is {t.n}?</h2>
                <p>{place || "See the official site"}</p>
                {t.x != null && t.y != null ? (
                  <>
                    <div className="ecp-map" role="img" aria-label={`US map: ${t.n}${place ? ` in ${place}` : ""} among ${allDots.length} US tournaments`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/ecnl-map/us-states.svg" alt="" width={975} height={610} loading="lazy" decoding="async" />
                      {allDots.filter((x) => x.s !== t.s).map((x) => (
                        <i key={x.s} className={nearSet.has(x.s) ? "ecp-mate" : undefined} style={{ left: `${((x.x as number) / 975) * 100}%`, top: `${((x.y as number) / 610) * 100}%` }} />
                      ))}
                      <i className="ecp-me" style={{ left: `${(t.x / 975) * 100}%`, top: `${(t.y / 610) * 100}%` }} />
                    </div>
                    <p className="ecp-key">
                      <span><i className="ecp-me" />{t.n}</span>
                      <span><i />Nearby events</span>
                    </p>
                  </>
                ) : (
                  <p className="tm-flag">{us ? t.st : `${t.co}${t.rg ? ` · ${t.rg}` : ""}`}</p>
                )}
                <p><a href={`${TOURNAMENT_PILLAR_PATH}#tm-title`}>Open the full tournament map ›</a></p>
              </section>

              <section className="ecp-card" aria-labelledby="tp-links">
                <h2 id="tp-links">Links</h2>
                <ul className="ecp-links">
                  <li><a href={TOURNAMENT_PILLAR_PATH}>All {TOURNAMENTS.length} youth soccer tournaments</a></li>
                  <li><a href={`${TOURNAMENT_PILLAR_PATH}#${info.id}`}>More {info.label.toLowerCase()}</a></li>
                  <li><a href="/blog/ecnl-mls-next-guest-player-rules">Guest player rules (ECNL, MLS NEXT)</a></li>
                  <li><a href="https://www.soccer-near-me.com/tournaments">Local tournaments on Soccer Near Me</a></li>
                  {us && <li><a href="https://www.soccer-near-me.com/rankings">Youth team rankings on Soccer Near Me</a></li>}
                </ul>
              </section>

              <section className="ecp-cta" aria-labelledby="tp-cta">
                <h2 id="tp-cta">Find your next game</h2>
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
