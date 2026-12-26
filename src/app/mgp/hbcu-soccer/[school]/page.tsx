// HBCU soccer program pages (Neil 2026-12-24): myguestplayers.com/hbcu-soccer/<school>, one per HBCU
// with varsity soccer, built from the 153 research (src/data/hbcu-soccer.ts). Same frame as the ECNL
// club profiles: hero with the school search, the men's / women's team facts with sources, division
// recruiting basics, a "where" map, other HBCU programs nearby and in the same conference, and the CTA.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BestFit } from "@/components/best-fit/best-fit";
import { BestFitCard } from "@/components/best-fit/best-fit-card";
import { HbcuSearch } from "@/components/blog/hbcu-search";
import { ClubCrest } from "@/components/blog/club-crest";
import {
  COLLEGE_PILLAR_URL, HBCU_HERO_BG, HBCU_PILLAR_SLUG, hbcuCrest, HBCU_SCHOOLS, HBCU_TABLE_ID, hbcuConfs, hbcuDivision, hbcuPath,
  hbcuSchool, hbcuSports, type HbcuSchool, type HbcuTeam,
} from "@/data/hbcu-soccer";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { ogCardUrl } from "@/lib/og";
import "@/components/blog/blog-article.css";
import "@/components/blog/ecnl-club.css";
import "@/components/blog/hbcu.css";

export const dynamicParams = false;
type Props = { params: Promise<{ school: string }> };

export function generateStaticParams() {
  return HBCU_SCHOOLS.map((s) => ({ school: s.slug }));
}

const host = (u: string) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
const place = (s: HbcuSchool) => `${s.city}, ${s.state}`;

function describe(s: HbcuSchool) {
  return `${s.n} (${place(s)}) has ${hbcuSports(s).toLowerCase()} soccer in ${hbcuDivision(s.div).long}, ${hbcuConfs(s).join(" and ")}. Coaches, records, links and how to get recruited.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { school } = await params;
  const s = hbcuSchool(school);
  if (!s) return {};
  const url = `${MGP_ORIGIN}${hbcuPath(s.slug)}`;
  const title = `${s.short} Soccer 2026-27: Division, Coaches & Recruiting | MyGuestPlayers`;
  const description = describe(s).slice(0, 158);
  // Share card with the school's own name (the header art was the same picture on every school).
  const image = { url: ogCardUrl("hbcu-soccer", `${s.n} soccer`, place(s)), width: 1200, height: 630, alt: `${s.n} soccer 2026-27` };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "MyGuestPlayers", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

function TeamCard({ label, t }: { label: string; t?: HbcuTeam }) {
  if (!t) {
    return (
      <div className="hb-team hb-none">
        <h3>{label}</h3>
        <p>No varsity team listed for 2026-27.</p>
      </div>
    );
  }
  return (
    <div className="hb-team">
      <h3>{label}</h3>
      <dl>
        <dt>Conference</dt><dd>{t.conf}</dd>
        {t.coach && (<><dt>Head coach</dt><dd>{t.coach}</dd></>)}
        {t.rec && (<><dt>2025 record</dt><dd>{t.rec}</dd></>)}
        {t.hon && (<><dt>Recent honors</dt><dd>{t.hon}</dd></>)}
        {t.note && (<><dt>Note</dt><dd>{t.note}</dd></>)}
        {t.url && (<><dt>Team site</dt><dd><a href={t.url} rel="nofollow noopener" target="_blank">{host(t.url)}</a></dd></>)}
      </dl>
    </div>
  );
}

export default async function HbcuProgramPage({ params }: Props) {
  const { school } = await params;
  const s = hbcuSchool(school);
  if (!s) notFound();
  const url = `${MGP_ORIGIN}${hbcuPath(s.slug)}`;
  const pillar = `/blog/${HBCU_PILLAR_SLUG}`;
  const d = hbcuDivision(s.div);
  const confs = hbcuConfs(s);
  const sports = hbcuSports(s);
  const mates = HBCU_SCHOOLS.filter((m) => m.slug !== s.slug && hbcuConfs(m).some((c) => confs.includes(c)));
  const sameState = HBCU_SCHOOLS.filter((m) => m.slug !== s.slug && m.state === s.state && !mates.includes(m));
  const line = [d.long, confs.join(" / "), `${sports} soccer`, place(s)].join(" · ");
  const teams = [s.women && { key: "women", name: `${s.n} women's soccer`, t: s.women }, s.men && { key: "men", name: `${s.n} men's soccer`, t: s.men }].filter(Boolean) as { key: string; name: string; t: HbcuTeam }[];
  const faq = [
    { q: `What division is ${s.short} soccer?`, a: `${s.n} plays ${d.long} soccer${confs.length ? ` in the ${confs.join(" and ")}` : ""}, as of the 2026-27 season.` },
    { q: `Does ${s.short} have ${s.men && s.women ? "men's and women's" : s.men ? "women's" : "men's"} soccer?`, a: s.men && s.women ? `Yes. ${s.short} has both a men's and a women's varsity soccer team.` : s.men ? `No. ${s.short} has a men's varsity soccer team but no women's team listed for 2026-27.` : `No. ${s.short} has a women's varsity soccer team but no men's team listed for 2026-27.` },
    ...teams.filter((x) => x.t.coach).map((x) => ({ q: `Who coaches ${s.short} ${x.key === "men" ? "men's" : "women's"} soccer?`, a: `${x.t.coach} is listed as head coach on the official team site (checked December 2026).` })),
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollegeOrUniversity",
        "@id": `${url}#school`,
        name: s.n,
        ...(s.alt ? { alternateName: s.alt } : {}),
        address: { "@type": "PostalAddress", addressLocality: s.city, addressRegion: s.state, addressCountry: "US" },
        logo: `${MGP_ORIGIN}${hbcuCrest(s.slug)}`,
        ...(s.site ? { sameAs: [s.site] } : {}),
      },
      ...teams.map((x) => ({
        "@type": "SportsTeam",
        "@id": `${url}#${x.key}`,
        name: x.name,
        sport: "Soccer",
        gender: x.key === "men" ? "https://schema.org/Male" : "https://schema.org/Female",
        parentOrganization: { "@id": `${url}#school` },
        memberOf: { "@type": "SportsOrganization", name: `${x.t.conf} (${d.long})` },
        ...(x.t.coach ? { coach: { "@type": "Person", name: x.t.coach } } : {}),
        ...(x.t.url ? { sameAs: [x.t.url] } : {}),
      })),
      {
        "@type": "WebPage",
        "@id": url,
        url,
        name: `${s.short} soccer 2026-27: division, coaches and recruiting`,
        description: describe(s),
        about: { "@id": `${url}#school` },
        isPartOf: { "@type": "WebSite", name: "MyGuestPlayers", url: MGP_ORIGIN },
      },
      {
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MyGuestPlayers", item: MGP_ORIGIN },
          { "@type": "ListItem", position: 2, name: "HBCU soccer programs", item: `${MGP_ORIGIN}${pillar}` },
          { "@type": "ListItem", position: 3, name: s.n, item: url },
        ],
      },
    ],
  };

  return (
    <MgpPage bare>
      <BestFit guide="hbcu" from={`/hbcu-soccer/${school}`} />
      <div className="bl bl-mgp">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <section className="ech-hero" aria-label={`${s.n} soccer`}>
          <div className="ech-top">
            <div className="ech-bg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={HBCU_HERO_BG.header} alt="" width={1600} height={900} fetchPriority="high" decoding="async" />
            </div>
            <div className="ech-in">
              <div className="ech-badge"><ClubCrest src={hbcuCrest(s.slug)} name={s.n} size={96} /></div>
              <p className="ech-kicker">HBCU soccer · 2026–27</p>
              <p className={`ech-name${s.short.length > 26 ? " ech-xl" : s.short.length > 17 ? " ech-l" : ""}`}>{s.short}<span>.</span></p>
              <p className="ech-line">{line}</p>
              <HbcuSearch current={s.slug} />
            </div>
          </div>
        </section>

        <div className="ecp-wrap">
          <nav className="ecp-crumbs" aria-label="Breadcrumb">
            <a href="/">MyGuestPlayers</a><span aria-hidden="true">/</span>
            <a href={pillar}>HBCU soccer</a><span aria-hidden="true">/</span>
            <span>{s.short}</span>
          </nav>
          <h1 className="ecp-h1">{s.n} soccer: division, coaches and recruiting</h1>
          <p className="ecp-dek">
            {s.n} in {place(s)} has {sports.toLowerCase()} varsity soccer in {d.long} ({confs.join(" and ")}).
            It&apos;s one of {HBCU_SCHOOLS.length} HBCUs in our <a href={pillar}>2026-27 HBCU soccer guide</a>.
          </p>

          <div className="ecp-grid">
            <div className="ecp-main">
              <BestFitCard guide="hbcu" path={school} />
              <h2 className="ecp-h2">{s.short} soccer teams in 2026-27</h2>
              <div className="hb-teams">
                <TeamCard label="Women's soccer" t={s.women} />
                <TeamCard label="Men's soccer" t={s.men} />
              </div>
              {s.note && <p>{s.note}</p>}
              <p className="ecp-note">
                Checked on the official athletics and conference sites, December 2026. Coaches and conferences change, so confirm on the team site before you reach out.
                {s.src.length > 0 && <> Sources: {s.src.map((u, i) => (<span key={u}>{i ? ", " : ""}<a href={u} rel="nofollow noopener" target="_blank">{host(u).split("/")[0]}</a></span>))}.</>}
              </p>

              <h2 className="ecp-h2">What does {d.short} mean for your player?</h2>
              {d.about.map((p) => <p key={p}>{p}</p>)}
              <p>Read <a href={COLLEGE_PILLAR_URL}>our parent&apos;s guide to college soccer levels and recruiting</a> for how the divisions compare.</p>

              <h2 className="ecp-h2">How do you get recruited by {s.short}?</h2>
              <ul>
                <li><strong>Email the coach first.</strong> Keep it short: grad year, position, club team and league, GPA, and a highlight link. Use the staff page on the team site.</li>
                <li><strong>Send film.</strong> A 3 to 5 minute highlight video plus one full game. Put your best clips first.</li>
                <li><strong>Go where the staff will be.</strong> Ask which showcases and ID camps they attend this year, and if the school runs its own camp.</li>
                <li><strong>Talk about money early.</strong> Ask what athletic aid and academic scholarships could look like, and fill in the FAFSA.</li>
                <li><strong>Visit if you can.</strong> Campus life is a big part of choosing an HBCU. Walk the campus and watch a home game.</li>
              </ul>
              <p>More guest games mean more film and more coaches watching. <a href="/guest-play/posts/new?kind=player">Post a free guest player profile</a> so teams can find your player.</p>

              <h2 className="ecp-h2">{s.short} soccer FAQ</h2>
              {faq.map((f) => (
                <div key={f.q}>
                  <h3>{f.q}</h3>
                  <p>{f.a}</p>
                </div>
              ))}

              {mates.length > 0 && (
                <>
                  <h2 className="ecp-h2">Other HBCU programs in the {confs.join(" / ")}</h2>
                  <ul className="ecp-list">
                    {mates.map((m) => (
                      <li key={m.slug}><a className="hb-li" href={hbcuPath(m.slug)}><ClubCrest src={hbcuCrest(m.slug)} name={m.n} size={24} />{m.n}</a> <small>{place(m)} · {hbcuSports(m)}</small></li>
                    ))}
                  </ul>
                </>
              )}
              {sameState.length > 0 && (
                <>
                  <h2 className="ecp-h2">More HBCU soccer programs in {s.stateName}</h2>
                  <ul className="ecp-list">
                    {sameState.map((m) => (
                      <li key={m.slug}><a className="hb-li" href={hbcuPath(m.slug)}><ClubCrest src={hbcuCrest(m.slug)} name={m.n} size={24} />{m.n}</a> <small>{m.div} · {hbcuSports(m)}</small></li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            <aside className="ecp-side">
              {s.x != null && s.y != null && (
                <section className="ecp-card" aria-labelledby="ecp-where">
                  <h2 id="ecp-where">Where is {s.short}?</h2>
                  <p>{place(s)} · {d.long}</p>
                  <div className="ecp-map" role="img" aria-label={`US map: ${s.n} in ${place(s)} among the ${HBCU_SCHOOLS.length} HBCU soccer programs`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/ecnl-map/us-states.svg" alt="" width={975} height={610} loading="lazy" decoding="async" />
                    {HBCU_SCHOOLS.filter((m) => m.slug !== s.slug && m.x != null).map((m) => (
                      <i key={m.slug} className={mates.includes(m) ? "ecp-mate" : undefined} style={{ left: `${(m.x! / 975) * 100}%`, top: `${(m.y! / 610) * 100}%` }} />
                    ))}
                    <i className="ecp-me" style={{ left: `${(s.x / 975) * 100}%`, top: `${(s.y / 610) * 100}%` }} />
                  </div>
                  <p className="ecp-key">
                    <span><i className="ecp-me" />{s.short}</span>
                    <span><i />Same conference</span>
                  </p>
                  <p><a href={`${pillar}#em-title`}>Open the full HBCU map ›</a></p>
                </section>
              )}

              <section className="ecp-card" aria-labelledby="ecp-links">
                <h2 id="ecp-links">Links</h2>
                <ul className="ecp-links">
                  <li><a href={`${pillar}#${HBCU_TABLE_ID}`}>All {HBCU_SCHOOLS.length} HBCU soccer programs</a></li>
                  <li><a href={COLLEGE_PILLAR_URL}>College soccer: levels, recruiting and scholarships</a></li>
                  <li><a href="https://myguestplayers.com/rankings">Youth club rankings on MyGuestPlayers</a></li>
                  {teams.filter((x) => x.t.url).map((x) => (
                    <li key={x.key}><a href={x.t.url} rel="nofollow noopener" target="_blank">{x.key === "men" ? "Men's" : "Women's"} team site</a></li>
                  ))}
                </ul>
              </section>

              <section className="ecp-cta" aria-labelledby="ecp-cta">
                <h2 id="ecp-cta">Get more games on film</h2>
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
