// NPL hero on the NPL pillar (Neil 2026-12-24): same look as the MLS / world academy heroes (Neil's
// ChatGPT NPL art, red-line kicker, big italic headline, search), with a row of
// league chips that open each league page. The headline is styled text, not a heading.
import { NPL_CLUBS, NPL_HERO_BG, NPL_LEAGUES, nplLeaguePath } from "@/data/npl";
import { NplSearch } from "./npl-search";
import { NplCrest } from "./npl-crest";
import "./academy-search.css";
import "./npl.css";

export function NplHero() {
  return (
    <section className="ac-hero" aria-label="NPL leagues and clubs search">
      <div className="ac-top">
        <picture className="ac-bg">
          <source media="(max-width: 700px)" srcSet={NPL_HERO_BG.phone} />
          <source srcSet={`${NPL_HERO_BG.w960} 960w, ${NPL_HERO_BG.wide} 1600w`} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={NPL_HERO_BG.wide} alt="" width={1600} height={900} fetchPriority="high" decoding="async" />
        </picture>
        <div className="ac-in">
          <p className="ac-kicker">2026–27 Season</p>
          <p className="ac-title">NPL<br />to N1<span>.</span></p>
          <p className="ac-sub">NPL is now the National 1 League (N1). All {NPL_LEAGUES.length} former NPL leagues and {NPL_CLUBS.length.toLocaleString("en-US")} clubs.</p>
          <NplSearch />
        </div>
      </div>
      <nav className="ac-crests ec-confs" aria-label="NPL leagues">
        <div className="ac-crests-in">
          <span className="ec-confs-h">Leagues</span>
          <ul>
            {NPL_LEAGUES.map((l) => (
              <li key={l.slug}><a className="npl-chip" href={nplLeaguePath(l.slug)}><NplCrest slug={l.slug} name={l.short} size={36} />{l.short} {l.nc > 0 && <small>{l.nc}</small>}</a></li>
            ))}
          </ul>
        </div>
      </nav>
    </section>
  );
}
