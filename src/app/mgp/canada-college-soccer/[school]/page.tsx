// Canadian college soccer program pages (Neil 2026-12-24): myguestplayers.com/canada-college-soccer/<school>,
// one per U SPORTS university and CCAA college with a men's or women's team, built from the 154 research
// (src/data/canada-college-data.ts). Hero with the program search, conference, teams, national and
// conference titles since 2015, a "where" map, scholarship + recruiting basics, and links.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BestFit } from "@/components/best-fit/best-fit";
import { BestFitCard } from "@/components/best-fit/best-fit-card";
import { CanadaSearch } from "@/components/blog/canada-search";
import { IndepCrest as SchoolCrest } from "@/components/blog/indep-crest";
import {
  CANADA_HERO_BG, CANADA_MAP, CANADA_PILLAR, CANADA_PROGRAMS, CANADA_TABLE_ID, PROVINCES, canadaPath, canadaProgram,
  canadaCrest, confLabel, conferenceOf, genders, type CanadaProgram,
} from "@/data/canada-college";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { ogCardUrl } from "@/lib/og";
import "@/components/blog/blog-article.css";
import "@/components/blog/ecnl-club.css";

export const dynamicParams = false;
type Props = { params: Promise<{ school: string }> };

export function generateStaticParams() {
  return CANADA_PROGRAMS.map((p) => ({ school: p.slug }));
}

const NAT = { "U SPORTS": "U SPORTS", CCAA: "CCAA" } as const;
const years = (ys: number[]) => (ys.length ? ys.join(", ") : "none");
const titleLine = (p: CanadaProgram) => {
  const t: string[] = [];
  if (p.natM.length) t.push(`men's ${NAT[p.assoc]} champions ${p.natM.join(", ")}`);
  if (p.natW.length) t.push(`women's ${NAT[p.assoc]} champions ${p.natW.join(", ")}`);
  return t.join("; ");
};

function describe(p: CanadaProgram) {
  const conf = conferenceOf(p);
  const tl = titleLine(p);
  return `${p.team} (${p.n}) soccer, ${p.city}, ${p.prov}: ${genders(p).toLowerCase()} teams in ${p.assoc} ${conf.name}${p.div ? ` ${p.div}` : ""}.${tl ? ` ${tl[0].toUpperCase()}${tl.slice(1)}.` : ""} Scholarships, recruiting and links.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { school } = await params;
  const p = canadaProgram(school);
  if (!p) return {};
  const url = `${MGP_ORIGIN}${canadaPath(p.slug)}`;
  const title = `${p.team} Soccer 2026-27: ${p.assoc} ${conferenceOf(p).name}, Titles & Recruiting | MyGuestPlayers`;
  const description = describe(p).slice(0, 300);
  // Share card with the school's own name (the pillar art was the same picture on every school).
  const image = { url: ogCardUrl("canada-college-soccer", `${p.team} soccer`, `${p.city}, ${PROVINCES[p.prov] ?? p.prov}`), width: 1200, height: 630, alt: `${p.team} soccer 2026-27` };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function CanadaProgramPage({ params }: Props) {
  const { school } = await params;
  const p = canadaProgram(school);
  if (!p) notFound();
  const conf = conferenceOf(p);
  const url = `${MGP_ORIGIN}${canadaPath(p.slug)}`;
  const mates = CANADA_PROGRAMS.filter((m) => m.slug !== p.slug && m.conf === p.conf).sort((a, b) => a.team.localeCompare(b.team));
  const near = CANADA_PROGRAMS.filter((m) => m.slug !== p.slug && m.prov === p.prov && m.conf !== p.conf).sort((a, b) => a.team.localeCompare(b.team));
  const uni = p.assoc === "U SPORTS";
  const kicker = `${p.assoc} · ${conf.name}${p.div ? ` ${p.div}` : ""}`;
  const line = [`${p.city}, ${PROVINCES[p.prov] ?? p.prov}`, `${genders(p)} soccer`].join(" · ");
  const confHref = `${CANADA_PILLAR}#${conf.id}`;
  const { w: W, h: H } = CANADA_MAP;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SportsTeam",
        "@id": `${url}#team`,
        name: `${p.team} soccer`,
        sport: "Soccer",
        url,
        ...(p.site ? { sameAs: [p.site] } : {}),
        memberOf: { "@type": "SportsOrganization", name: `${p.assoc} ${conf.long}` },
        parentOrganization: {
          "@type": uni ? "CollegeOrUniversity" : "EducationalOrganization",
          name: p.n,
          address: { "@type": "PostalAddress", addressLocality: p.city, addressRegion: p.prov, addressCountry: "CA" },
        },
      },
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${p.team} soccer 2026-27`,
        description: describe(p),
        about: { "@id": `${url}#team` },
        isPartOf: { "@type": "WebSite", name: "MyGuestPlayers", url: MGP_ORIGIN },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MyGuestPlayers", item: MGP_ORIGIN },
          { "@type": "ListItem", position: 2, name: "College soccer in Canada", item: `${MGP_ORIGIN}${CANADA_PILLAR}` },
          { "@type": "ListItem", position: 3, name: p.team, item: url },
        ],
      },
    ],
  };

  return (
    <MgpPage bare>
      <BestFit guide="canada" from={`/canada-college-soccer/${school}`} />
      <div className="bl bl-mgp">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="ech-hero" aria-label={`${p.team} soccer`}>
          <div className="ech-top">
            <div className="ech-bg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={CANADA_HERO_BG.wide} alt="" width={1920} height={700} fetchPriority="high" decoding="async" />
            </div>
            <div className="ech-in">
              <SchoolCrest src={canadaCrest(p.slug)} name={p.team} size={88} className="ech-crest" eager />
              <p className="ech-kicker">{kicker} · 2026–27</p>
              <p className={`ech-name${p.team.length > 26 ? " ech-xl" : p.team.length > 17 ? " ech-l" : ""}`}>{p.team}<span>.</span></p>
              <p className="ech-line">{line}</p>
              <CanadaSearch />
            </div>
          </div>
        </section>

        <div className="ecp-wrap">
          <nav className="ecp-crumbs" aria-label="Breadcrumb">
            <a href="/">MyGuestPlayers</a><span aria-hidden="true">/</span>
            <a href={CANADA_PILLAR}>College soccer in Canada</a><span aria-hidden="true">/</span>
            <span>{p.team}</span>
          </nav>
          <h1 className="ecp-h1">{p.team} soccer: teams, titles and recruiting</h1>
          <p className="ecp-dek">
            {p.n} plays {uni ? "university" : "college"} soccer in <a href={confHref}>{p.assoc} {conf.name}</a>
            {p.div ? `, ${p.div} division` : ""}. Based in {p.city}, {PROVINCES[p.prov] ?? p.prov}.
          </p>

          <div className="ecp-grid">
            <div className="ecp-main">
              <BestFitCard guide="canada" path={school} />
              <h2 className="ecp-h2">{p.team} at a glance</h2>
              <ul className="ecp-stats">
                <li className="ecp-rank"><b>{p.natM.length + p.natW.length}</b><span>{p.assoc} national titles since 2015</span></li>
                <li><b>{p.m ? "Yes" : "No"}</b><span>Men&apos;s team</span></li>
                <li><b>{p.w ? "Yes" : "No"}</b><span>Women&apos;s team</span></li>
                <li><b>{p.cM.length}</b><span>Men&apos;s {conf.name} titles since 2015</span></li>
                <li><b>{p.cW.length}</b><span>Women&apos;s {conf.name} titles since 2015</span></li>
              </ul>
              <p className="ecp-note">
                Titles count seasons 2015 to 2026 (no 2020 season). Sources: {p.assoc} and {conf.name} champions lists, checked December 24, 2026.{" "}
                <a href={`${CANADA_PILLAR}#${CANADA_TABLE_ID}`}>Compare every program</a>.
              </p>

              <dl className="ecp-facts">
                <dt>School</dt><dd>{p.n}</dd>
                <dt>Location</dt><dd>{p.city}, {PROVINCES[p.prov] ?? p.prov}</dd>
                <dt>League</dt><dd>{p.assoc} ({uni ? "Canadian universities" : "Canadian colleges"})</dd>
                <dt>Conference</dt><dd><a href={confHref}>{conf.long}</a>{p.div ? `, ${p.div}` : ""}</dd>
                {p.m && (<><dt>Men&apos;s national titles</dt><dd>{years(p.natM)}</dd></>)}
                {p.w && (<><dt>Women&apos;s national titles</dt><dd>{years(p.natW)}</dd></>)}
                {p.m && (<><dt>Men&apos;s {conf.name} titles</dt><dd>{years(p.cM)}</dd></>)}
                {p.w && (<><dt>Women&apos;s {conf.name} titles</dt><dd>{years(p.cW)}</dd></>)}
                {p.site && (<><dt>Athletics site</dt><dd><a href={p.site} rel="nofollow noopener" target="_blank">{p.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></dd></>)}
              </dl>
              {p.note && <p className="ecp-note">{p.note}</p>}

              <h2 className="ecp-h2">Can {p.team} give a soccer scholarship?</h2>
              {uni ? (
                <>
                  <p>Yes. U SPORTS schools can give athletic financial awards (AFAs). An AFA can&apos;t be more than tuition and compulsory fees for the year, and it doesn&apos;t cover rent, food or books.</p>
                  <p>Since 2024-25, a first-year player only needs to be accepted and enrolled in a degree program to get one. The old 80% high school average rule is gone. Academic awards sit outside that cap, so good grades can add up.</p>
                  <p>Schools can set lower limits of their own, so ask {p.team} coaches what they can offer.</p>
                </>
              ) : (
                <>
                  <p>It depends on the conference and the college. The CCAA sets no national amount for athletic awards; its conferences and colleges set the limits. Ask the {p.team} coaches what they offer and what it covers.</p>
                  {p.conf === "acac" && <p>Alberta residents on ACAC teams can also apply for the Government of Alberta&apos;s $1,800 Alberta Athletic Award (from their second term, with at least a 2.0 GPA).</p>}
                  <p>To play, CCAA athletes must be full-time (at least 9 credits a semester), pass 18 credits a year, and get 5 years of eligibility in total.</p>
                </>
              )}

              <h2 className="ecp-h2">How do you get recruited by {p.team}?</h2>
              <p>Email the coaching staff early, with a short highlight video, your game schedule and your grades. Canadian coaches watch the top club and pro-am leagues, provincial programs, showcases and their own ID camps.</p>
              <ul>
                <li><strong>Start:</strong> the year before your final year of high school{p.prov === "QC" ? " (or CEGEP in Quebec)" : ""} is a good time to make contact.</li>
                <li><strong>Get seen:</strong> play at the highest level you can, and invite coaches to games near {p.city}.</li>
                <li><strong>Visit:</strong> ask about an ID camp or a training session on campus.</li>
              </ul>
              <p>Playing as a guest player at a big tournament is one more way to get in front of coaches. <a href="/guest-play/posts/new?kind=player">Post a free guest player profile</a> or <a href="/browse">browse teams looking for players</a>.</p>

              {mates.length > 0 && (
                <>
                  <h2 className="ecp-h2">Other {p.assoc} {conf.name} programs</h2>
                  <ul className="ecp-list">
                    {mates.map((m) => (
                      <li key={m.slug}><SchoolCrest src={canadaCrest(m.slug)} name={m.team} size={24} /><a href={canadaPath(m.slug)}>{m.team}</a> <small>{m.city}, {m.prov}{m.div ? ` · ${m.div}` : ""}</small></li>
                    ))}
                  </ul>
                </>
              )}
              {near.length > 0 && (
                <>
                  <h2 className="ecp-h2">More soccer programs in {PROVINCES[p.prov] ?? p.prov}</h2>
                  <ul className="ecp-list">
                    {near.map((m) => (
                      <li key={m.slug}><SchoolCrest src={canadaCrest(m.slug)} name={m.team} size={24} /><a href={canadaPath(m.slug)}>{m.team}</a> <small>{confLabel(m)}</small></li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <aside className="ecp-side">
              <section className="ecp-card" aria-labelledby="ccp-where">
                <h2 id="ccp-where">Where is {p.team}?</h2>
                <p>{p.city}, {p.prov} · {p.assoc} {conf.name}</p>
                <div className="ecp-map" role="img" aria-label={`Map of Canada: ${p.team} in ${p.city} among ${CANADA_PROGRAMS.length} college soccer programs`} style={{ aspectRatio: `${W}/${H}` }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={CANADA_MAP.src} alt="" width={W} height={H} loading="lazy" decoding="async" />
                  {CANADA_PROGRAMS.filter((m) => m.slug !== p.slug).map((m) => (
                    <i key={m.slug} className={m.conf === p.conf ? "ecp-mate" : undefined} style={{ left: `${(m.x / W) * 100}%`, top: `${(m.y / H) * 100}%` }} />
                  ))}
                  <i className="ecp-me" style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }} />
                </div>
                <p className="ecp-key">
                  <span><i className="ecp-me" />{p.team}</span>
                  <span><i />{p.assoc} {conf.name}</span>
                </p>
                <p><a href={`${CANADA_PILLAR}#cm-title`}>Open the full map ›</a></p>
              </section>

              <section className="ecp-card" aria-labelledby="ccp-links">
                <h2 id="ccp-links">Links</h2>
                <ul className="ecp-links">
                  <li><a href={CANADA_PILLAR}>College soccer in Canada: the full guide</a></li>
                  <li><a href={`${CANADA_PILLAR}#${CANADA_TABLE_ID}`}>All {CANADA_PROGRAMS.length} programs</a></li>
                  {p.mUrl && <li><a href={p.mUrl} rel="nofollow noopener" target="_blank">{p.team} men&apos;s soccer (official)</a></li>}
                  {p.wUrl && <li><a href={p.wUrl} rel="nofollow noopener" target="_blank">{p.team} women&apos;s soccer (official)</a></li>}
                </ul>
              </section>

              <section className="ecp-cta" aria-labelledby="ccp-cta">
                <h2 id="ccp-cta">Find your next game</h2>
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
