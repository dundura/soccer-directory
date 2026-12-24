// Youth soccer camp pages (Neil 2026-12-24): myguestplayers.com/youth-soccer-camps/<slug>, one per camp
// in the 2026-27 camps list (src/data/camps.json, every fact checked on the camp's official page).
// Same build as the youth tournament pages: hero with the camp search, key facts (blank fields hidden,
// never guessed), "before you book" checks, nearby and similar camps, links and the guest profile CTA.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { TournamentSearch } from "@/components/blog/tournament-search";
import { TournamentLogo } from "@/components/blog/tournament-logo";
import {
  CAMPS, CAMP_ART, CAMP_PILLAR_PATH, CAMP_UPDATED, STATE_NAMES, camp, campLogo, campPath, campPicks, campPlace, campType,
  campWhen, campsLikeThis, campsNearby, type Camp,
} from "@/data/camps";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import "@/components/blog/blog-article.css";
import "@/components/blog/ecnl-club.css";
import "@/components/blog/tournament.css";
import "@/components/blog/camps.css";

export const dynamicParams = false;
type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CAMPS.map((c) => ({ slug: c.s }));
}

const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const TABLE_ID = "camp-list";

function pageTitle(c: Camp): string {
  const a = `${c.n} 2026-27: Dates, Ages + Cost`;
  if (a.length <= 60) return a;
  const b = `${c.n}: Dates + Cost`;
  return b.length <= 60 ? b : c.n.length <= 60 ? c.n : `${c.n.slice(0, 57)}...`;
}

function describe(c: Camp): string {
  const place = campPlace(c);
  const bits = [
    `${c.n}${place && place !== "Nationwide" ? ` in ${place}` : ""}`,
    c.ag ? `ages ${c.ag}` : "",
    c.d27 ? `2027 dates ${c.d27}` : "",
  ].filter(Boolean);
  const s = `${bits.join(", ")}. Dates, cost, official link and what to ask before you book.`;
  if (s.length <= 160) return s;
  const s2 = `${bits.slice(0, 2).join(", ")}. Dates, cost and official link.`;
  return s2.length <= 160 ? s2 : `${s2.slice(0, 157)}...`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = camp(slug);
  if (!c) return {};
  const url = `${MGP_ORIGIN}${campPath(c.s)}`;
  const ttl = `${pageTitle(c)} | MyGuestPlayers`;
  const description = describe(c);
  const image = { url: `${url}/card`, width: 1200, height: 630, alt: `${c.n} 2026-27` };
  return {
    title: { absolute: ttl },
    description,
    alternates: { canonical: url },
    openGraph: { title: ttl, description, url, siteName: "MyGuestPlayers", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title: ttl, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function CampPage({ params }: Props) {
  const { slug } = await params;
  const c = camp(slug);
  if (!c) notFound();
  const url = `${MGP_ORIGIN}${campPath(c.s)}`;
  const place = campPlace(c);
  const type = campType(c);
  const logo = campLogo(c);
  const near = campsNearby(c);
  const like = campsLikeThis(c);
  const national = c.st === "US";
  const stateName = STATE_NAMES[c.st] ?? c.st;
  const line = [place, c.ag ? `Ages ${c.ag}` : "", c.d27 ? `2027: ${c.d27}` : ""].filter(Boolean).join(" · ");
  const specialties = c.sp ? c.sp.split(/;\s*/).filter(Boolean).join(", ") : "";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${c.n} 2026-27: dates, ages and cost`,
        description: describe(c),
        dateModified: CAMP_UPDATED,
        about: {
          "@type": "Organization",
          name: c.o || c.n,
          ...(c.url ? { url: c.url } : {}),
          ...(logo ? { logo: `${MGP_ORIGIN}${logo}` } : {}),
        },
        isPartOf: { "@type": "WebSite", name: "MyGuestPlayers", url: MGP_ORIGIN },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MyGuestPlayers", item: MGP_ORIGIN },
          { "@type": "ListItem", position: 2, name: "Youth soccer camps 2026-27", item: `${MGP_ORIGIN}${CAMP_PILLAR_PATH}` },
          { "@type": "ListItem", position: 3, name: c.n, item: url },
        ],
      },
    ],
  };

  return (
    <MgpPage bare>
      <div className="bl bl-mgp">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="ech-hero cp-hero" aria-label={c.n}>
          <div className="ech-top">
            <div className="ech-bg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={CAMP_ART.generic} alt="" width={1600} height={900} fetchPriority="high" decoding="async" />
            </div>
            <div className="ech-in">
              <TournamentLogo src={logo} name={c.o || c.n} size={96} className="tm-herologo" eager />
              <p className="ech-kicker">{type.one} · 2026–27</p>
              <p className={`ech-name${c.n.length > 26 ? " ech-xl" : c.n.length > 17 ? " ech-l" : ""}`}>{c.n}<span>.</span></p>
              {line && <p className="ech-line">{line}</p>}
              <TournamentSearch rows={campPicks()} tableId={TABLE_ID} pillarHref={CAMP_PILLAR_PATH} basePath="/youth-soccer-camps" noun="camp" label="Camp" placeholder="Type a camp, club, city or state" />
            </div>
          </div>
        </section>

        <div className="ecp-wrap">
          <nav className="ecp-crumbs" aria-label="Breadcrumb">
            <a href="/">MyGuestPlayers</a><span aria-hidden="true">/</span>
            <a href={CAMP_PILLAR_PATH}>Youth soccer camps</a><span aria-hidden="true">/</span>
            <span>{c.n}</span>
          </nav>
          <h1 className="ecp-h1">{c.n} 2026-27: dates, ages and cost</h1>
          <p className="ecp-dek">
            {c.n} is {/^[aeiou]/i.test(type.one) ? "an" : "a"} {type.one.toLowerCase()}{national ? " that runs in many states" : place ? ` in ${place}` : ""}
            {c.o && !c.o.toLowerCase().startsWith(c.n.toLowerCase()) ? <>, run by {c.o}</> : null}. It&apos;s one of the camps in our <a href={CAMP_PILLAR_PATH}>2026-27 youth soccer camps guide</a>.
          </p>

          <div className="ecp-grid">
            <div className="ecp-main">
              <h2 className="ecp-h2">{c.n} at a glance</h2>
              <dl className="ecp-facts">
                <dt>Type</dt><dd>{type.one}{c.ov && c.t !== "overnight" ? " (overnight option)" : ""}</dd>
                {c.o && (<><dt>Run by</dt><dd>{c.o}</dd></>)}
                <dt>Where</dt><dd>{place || "See the official site"}</dd>
                {c.ag && (<><dt>Ages</dt><dd>{c.ag}</dd></>)}
                {c.g && (<><dt>Who</dt><dd>{c.g}</dd></>)}
                {specialties && (<><dt>Focus</dt><dd>{cap(specialties)}</dd></>)}
                {c.se && (<><dt>Season</dt><dd>{cap(c.se.replace(/;\s*/g, ", "))}</dd></>)}
                {c.d26 && (<><dt>2026 dates</dt><dd>{c.d26}</dd></>)}
                <dt>2027 dates</dt><dd>{c.d27 || "Not published yet"}</dd>
                <dt>Price</dt><dd>{c.p || "Not published"}</dd>
                {c.url && (<><dt>Official site</dt><dd><a href={c.url} rel="nofollow noopener" target="_blank">{host(c.url)}</a></dd></>)}
              </dl>
              <p className="ecp-note">
                {c.d27 ? <>Dates as published by the camp.</> : <>Summer 2026 is over and the camp hasn&apos;t posted its next dates yet. Check the official site for updates.</>}
                {" "}Prices and dates change, so always confirm on the official site before you book. Checked Dec 24, 2026.
              </p>
              {c.note && (
                <>
                  <h2 className="ecp-h2">About this camp</h2>
                  <p>{c.note}</p>
                </>
              )}
              <div className="ecp-btns cp-btns">
                {c.url && <a className="ecp-red" href={c.url} rel="nofollow noopener" target="_blank">Official camp page</a>}
                <a className="ecp-ghost" href={CAMP_PILLAR_PATH}>All {CAMPS.length} camps</a>
              </div>

              <h2 className="ecp-h2">Before you book</h2>
              <ul>
                <li><strong>Who coaches each group?</strong> Ask whether the club&apos;s own coaches run the sessions or a partner company does.</li>
                <li><strong>How many kids per coach?</strong> Smaller groups mean more touches and more feedback.</li>
                <li><strong>What is the refund policy?</strong> Some camps give credit, not cash, if your child can&apos;t go.</li>
              </ul>
              <p>Camp puts your player in front of new coaches. When a team is short a player for a tournament, they often call someone they&apos;ve seen. <a href="/guest-play/posts/new?kind=player">Post a free guest player profile</a> so coaches can find your player, or <a href="/browse">browse teams looking for guest players</a>.</p>

              {near.length > 0 && (
                <>
                  <h2 className="ecp-h2">{national ? "More national camp brands" : `More soccer camps in ${stateName}`}</h2>
                  <ul className="ecp-list">
                    {near.map((x) => (
                      <li key={x.s} className="tm-li"><TournamentLogo src={campLogo(x)} name={x.o || x.n} size={28} /><a href={campPath(x.s)}>{x.n}</a> <small>{[campPlace(x), campType(x).one].filter(Boolean).join(" · ")}</small></li>
                    ))}
                  </ul>
                </>
              )}
              {like.length > 0 && (
                <>
                  <h2 className="ecp-h2">More {type.label.toLowerCase()}</h2>
                  <ul className="ecp-list">
                    {like.map((x) => (
                      <li key={x.s} className="tm-li"><TournamentLogo src={campLogo(x)} name={x.o || x.n} size={28} /><a href={campPath(x.s)}>{x.n}</a> <small>{[campPlace(x), campWhen(x)].filter(Boolean).join(" · ")}</small></li>
                    ))}
                  </ul>
                </>
              )}
              {(c.src || c.url) && (
                <p className="ecp-note">Source: <a href={c.src || c.url} rel="nofollow noopener" target="_blank">{host(c.src || c.url)}</a>, checked Dec 24, 2026. We list a fact only when the camp publishes it.</p>
              )}
            </div>

            <aside className="ecp-side">
              <section className="ecp-card" aria-labelledby="cp-where">
                <h2 id="cp-where">Where is {c.n}?</h2>
                <p className="tm-flag">{place || "See the official site"}</p>
                {!national && <p><a href={`${CAMP_PILLAR_PATH}#state-${c.st.toLowerCase()}`}>All camps in {stateName} ›</a></p>}
              </section>

              <section className="ecp-card" aria-labelledby="cp-links">
                <h2 id="cp-links">Links</h2>
                <ul className="ecp-links">
                  <li><a href={CAMP_PILLAR_PATH}>All {CAMPS.length} youth soccer camps</a></li>
                  <li><a href={`${CAMP_PILLAR_PATH}#how-to-choose`}>How to choose a soccer camp</a></li>
                  <li><a href={`${CAMP_PILLAR_PATH}#what-to-bring`}>What to bring to camp</a></li>
                  <li><a href="/blog/youth-soccer-tournaments-2026-27">Youth soccer tournaments 2026-27</a></li>
                  <li><a href="https://www.soccer-near-me.com/camps">Local camps on Soccer Near Me</a></li>
                </ul>
              </section>

              <section className="ecp-cta" aria-labelledby="cp-cta">
                <h2 id="cp-cta">Find your next game</h2>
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
