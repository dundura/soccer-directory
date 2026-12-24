// Club search form + result cards (Neil 2026-12-24). One search, on myguestplayers.com/clubs. The same
// form shows on the MyGuestPlayers home page and, labeled "Club search powered by MyGuestPlayers", on
// soccer-near-me.com, where it submits to the MyGuestPlayers results (action = absolute URL).
// Plain GET form: no client JavaScript, works before hydration, results are filtered on the server.
import { US_STATE_CODES } from "@/lib/guest-community";
import { CLUB_LEAGUES, LEAGUE_SLUG, type ClubLeague } from "@/lib/club-leagues";
import type { ClubResult } from "@/lib/club-index";
import "./club-search.css";

const STATE_OPTIONS: [string, string][] = [
  ...Object.entries(US_STATE_CODES).map(([n, c]) => [c, n] as [string, string]),
  ["CAN", "Canada"],
  ["INTL", "Outside US & Canada"],
];

export function ClubSearchForm({ action = "/clubs", q = "", state = "", city = "", league = "", variant = "full", poweredBy = false }: {
  action?: string; q?: string; state?: string; city?: string; league?: string; variant?: "full" | "compact"; poweredBy?: boolean;
}) {
  return (
    <form action={action} method="get" role="search" aria-label="Club search" className={`cs-form cs-${variant}`}>
      {poweredBy && (
        <p className="cs-powered">
          <strong>Club search</strong> powered by <a href="https://myguestplayers.com/clubs">MyGuestPlayers</a>
        </p>
      )}
      <div className="cs-fields">
        <label className="cs-field cs-q">
          <span className="cs-lab">Club</span>
          <input type="search" name="q" defaultValue={q} placeholder="Club name" autoComplete="off" enterKeyHint="search" />
        </label>
        <label className="cs-field cs-state">
          <span className="cs-lab">State</span>
          <select name="state" defaultValue={state}>
            <option value="">All states</option>
            {STATE_OPTIONS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        {variant === "full" && (
          <label className="cs-field cs-city">
            <span className="cs-lab">City</span>
            <input type="text" name="city" defaultValue={city} placeholder="Any city" autoComplete="address-level2" />
          </label>
        )}
        {league && <input type="hidden" name="league" value={league} />}
        <button type="submit" className="cs-go">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          Find clubs
        </button>
      </div>
    </form>
  );
}

/** League chips: links that keep the other filters. */
export function ClubLeagueChips({ params, active, counts }: { params: Record<string, string>; active: ClubLeague | null; counts: Record<ClubLeague, number> }) {
  const href = (league?: ClubLeague) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "league" && k !== "page") u.set(k, v);
    if (league) u.set("league", LEAGUE_SLUG[league]);
    const s = u.toString();
    return `/clubs${s ? `?${s}` : ""}`;
  };
  return (
    <nav className="cs-chips" aria-label="Filter by league">
      <a href={href()} aria-current={!active ? "page" : undefined}>All</a>
      {CLUB_LEAGUES.filter((l) => counts[l] > 0 || l === active).map((l) => (
        <a key={l} href={href(l)} aria-current={active === l ? "page" : undefined}>{l}<small>{counts[l].toLocaleString()}</small></a>
      ))}
    </nav>
  );
}

function initials(name: string) {
  const words = name.replace(/\(.*?\)/g, " ").split(/[^A-Za-z0-9]+/).filter((w) => w && !/^(fc|sc|the|of|and|soccer|club|youth|futbol)$/i.test(w));
  if (words.length === 1 && /^[A-Z0-9]{2,4}$/.test(words[0])) return words[0];
  return (words.length > 1 ? words.slice(0, 2).map((w) => w[0]) : [words[0]?.slice(0, 2) ?? "?"]).join("").toUpperCase();
}

/** preview: a blurred teaser behind the email gate (no links, hidden from screen readers). */
export function ClubCard({ c, preview = false }: { c: ClubResult; preview?: boolean }) {
  const place = [c.city, c.state || (c.country !== "United States" ? c.country : "")].filter(Boolean).join(", ");
  const ext = (href: string) => /^https?:/.test(href) && !href.startsWith("https://myguestplayers.com");
  const more = c.pages.slice(1, 4);
  return (
    <li className="cs-card">
      {c.crest ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="cs-crest" src={c.crest} alt="" width={56} height={56} loading="lazy" decoding="async" />
      ) : (
        <span className="cs-crest cs-crest-i" aria-hidden="true">{initials(c.name)}</span>
      )}
      <div className="cs-body">
        <h3>{preview ? <span className="cs-main">{c.name}</span> : <a href={c.href} className="cs-main">{c.name}</a>}</h3>
        {place && <p className="cs-place">{place}</p>}
        {c.leagues.length > 0 && (
          <p className="cs-leagues">{c.leagues.map((l) => <span key={l}>{l}</span>)}</p>
        )}
        <p className="cs-open">
          {c.pages[0].label}{ext(c.href) && !/soccer near me/i.test(c.pages[0].label) ? " on Soccer Near Me" : ""} ›
          {more.length > 0 && !preview && <span className="cs-more">{more.map((p) => <a key={p.href} href={p.href}>{p.label}</a>)}</span>}
        </p>
      </div>
    </li>
  );
}

export function ClubPager({ params, page, pages }: { params: Record<string, string>; page: number; pages: number }) {
  if (pages < 2) return null;
  const href = (n: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") u.set(k, v);
    if (n > 1) u.set("page", String(n));
    const s = u.toString();
    return `/clubs${s ? `?${s}` : ""}`;
  };
  return (
    <nav className="cs-pager" aria-label="Pages">
      {page > 1 ? <a href={href(page - 1)} rel="prev">‹ Previous</a> : <span />}
      <span>Page {page} of {pages}</span>
      {page < pages ? <a href={href(page + 1)} rel="next">Next ›</a> : <span />}
    </nav>
  );
}
