"use client";

// Redesigned directory template: heading + breadcrumb, search/filter toolbar, featured cards,
// list or grid results and numbered pages. Filtering stays client-side on the same records the
// page already loads. Query parameter names are the existing ones (search, state, specialty,
// category, type ...), read on load and kept in the address bar as filters change.
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "./icon";
import { GridCard, RowCard, Crumbs, ListCTA, type CardListing } from "./cards";
import { AnytimeInlineCTA } from "@/components/ui";
import { FilterToolbar, ResultCount } from "./filter-toolbar";
import { SignupWall, useSignupWall } from "@/components/mgp/guest-guide";
import "@/components/mgp/mgp-hub.css";

export type DirItem = CardListing & {
  id: string;
  /** Lower-cased text the search box matches against. */
  text: string;
  /** Field values used by the filters (key -> value). */
  values: Record<string, string | null | undefined>;
  /** Day ("YYYY-MM-DD") the event ended. Set only on past events: they leave the main list for the
   *  collapsed "Past events." section at the bottom (camps, tournaments). */
  ended?: string;
};

export type FilterDef = {
  key: string;
  label: string;            // accessible label, e.g. "State"
  allLabel: string;         // first option, e.g. "All states"
  options: (string | { value: string; label: string })[];
  param?: string;           // URL parameter, defaults to key
  match?: (item: DirItem, value: string) => boolean;
};

export type TabDef = { key: string; label: string; match: (item: DirItem) => boolean };

const PER_PAGE = 12;

type DirectoryProps = {
  title: string;
  intro?: string;
  items: DirItem[];
  filters: FilterDef[];
  noun: string;
  nounPlural: string;
  featuredTitle?: string;
  tabs?: { param: string; list: TabDef[] };
  searchPlaceholder?: string;
  aboveResults?: ReactNode;
  belowResults?: ReactNode;
  /** Extra controls under a result row (e.g. the admin-only "Move to past" button on tryouts). */
  rowExtra?: (item: DirItem) => ReactNode;
  /** Sign-up wall (Neil 2026-12-25, the team search): the first 3 results, then "Sign up free to see all N". */
  wall?: boolean;
  /** Newer MGP look (Neil 2026-12-26, like the menu hubs): navy hero fading into this photo, the title
   *  ending with a period, no subtext. Without it the plain heading + intro is shown. */
  hero?: { image: string; title: string };
};

// useSearchParams makes the page render client-side only, so without a fallback the server HTML
// had no <h1> and no listing links (Ahrefs: "H1 missing", "Orphan page"). The fallback is the
// server-rendered version: heading plus a plain link to every listing. The full view replaces it on load.
export function DirectoryView(props: DirectoryProps) {
  return (
    <Suspense fallback={<DirectoryFallback {...props} />}>
      <DirectoryViewInner {...props} />
    </Suspense>
  );
}

function DirectoryFallback({ title, intro, items, nounPlural, hero }: DirectoryProps) {
  const link = (it: DirItem) => (
    <li key={it.id}><a href={it.href} className="font-semibold text-primary hover:underline">{it.name}</a>{it.place ? <span className="text-muted"> · {it.place}</span> : null}</li>
  );
  const past = items.filter((i) => i.ended);
  return (
    <div className="sn-page">
      <DirHeading title={title} intro={intro} hero={hero} />
      <div className="sn-wrap pb-16">
        <h2 className="sr-only">All {nounPlural}</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{items.filter((i) => !i.ended).map(link)}</ul>
        {past.length > 0 && (
          <details className="sn-past">
            <summary><span className="sn-h">Past events.</span> <span className="sn-past-count">({past.length})</span></summary>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 mt-4">{past.map(link)}</ul>
          </details>
        )}
      </div>
    </div>
  );
}

/** "Soccer camps." -> ["Soccer", "camps."] so the last word can be red (as on the menu hubs). */
function splitTitle(t: string): [string, string] {
  const i = t.trim().lastIndexOf(" ");
  return i < 0 ? ["", t] : [t.slice(0, i), t.slice(i + 1)];
}

function DirHeading({ title, intro, hero }: Pick<DirectoryProps, "title" | "intro" | "hero">) {
  if (hero) {
    const [lead, last] = splitTitle(hero.title);
    return (
      <>
        <div className="mh">
          <header className="mh-hero">
            <img className="mh-banner" src={hero.image} alt="" width={1600} height={900} fetchPriority="high" />
            <div className="sn-wrap mh-herotext">
              <h1>{lead && <>{lead} </>}<em>{last}</em></h1>
            </div>
          </header>
        </div>
        <div className="sn-wrap sn-herocrumb"><Crumbs items={[[title]]} /></div>
      </>
    );
  }
  return (
    <div className="sn-wrap sn-heading">
      <Crumbs items={[[title]]} />
      <h1>{title}</h1>
      {intro && <p>{intro}</p>}
    </div>
  );
}

function DirectoryViewInner({
  title, intro, items, filters, noun, nounPlural, featuredTitle, tabs, searchPlaceholder, aboveResults, belowResults, rowExtra, wall, hero,
}: DirectoryProps) {
  const { unlocked } = useSignupWall();
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || params.get("q") || "");
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(filters.map((f) => [f.key, params.get(f.param || f.key) || ""])),
  );
  const [tab, setTab] = useState(() => (tabs && params.get(tabs.param)) || tabs?.list[0].key || "");
  const [page, setPage] = useState(() => Math.max(1, Number(params.get("page")) || 1));
  const [view, setView] = useState<"list" | "grid">("list");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shuffle, setShuffle] = useState(0);

  // Featured order is shuffled after hydration (server and first client render match).
  useEffect(() => { setShuffle(Math.random() || 0.5); }, []);

  // Keep the address bar in sync, with the same parameter names the site already uses.
  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const set = (k: string, v: string) => (v ? qs.set(k, v) : qs.delete(k));
    set("search", search.trim());
    qs.delete("q");
    for (const f of filters) set(f.param || f.key, values[f.key] || "");
    if (tabs) set(tabs.param, tab && tab !== tabs.list[0].key ? tab : "");
    set("page", page > 1 ? String(page) : "");
    const next = window.location.pathname + (qs.toString() ? "?" + qs : "") + window.location.hash;
    if (next !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(window.history.state, "", next);
  }, [search, values, tab, page, filters, tabs]);

  const activeTab = tabs?.list.find((t) => t.key === tab);
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = useMemo(() => items.filter((it) => {
    if (activeTab && !activeTab.match(it)) return false;
    if (words.length && !words.every((w) => it.text.includes(w))) return false;
    for (const f of filters) {
      const v = values[f.key];
      if (!v) continue;
      if (f.match ? !f.match(it, v) : (it.values[f.key] || "") !== v) return false;
    }
    return true;
  }), [items, activeTab, words.join(" "), filters, values]); // eslint-disable-line react-hooks/exhaustive-deps

  const hasFilters = !!(words.length || Object.values(values).some(Boolean));
  // Past events (item.ended set) only show in the collapsed section at the bottom, newest first;
  // featured, the count, the pages and the sign-up wall all use the upcoming ones.
  const upcoming = useMemo(() => filtered.filter((i) => !i.ended), [filtered]);
  const past = useMemo(() => filtered.filter((i) => i.ended).sort((a, b) => (b.ended || "").localeCompare(a.ended || "")), [filtered]);
  const featured = useMemo(() => {
    const f = upcoming.filter((i) => i.featured);
    if (!shuffle) return f;
    return [...f].map((x, i) => ({ x, r: Math.sin((i + 1) * shuffle * 9973) })).sort((a, b) => a.r - b.r).map((o) => o.x);
  }, [upcoming, shuffle]);
  const top = !hasFilters ? featured.slice(0, 3) : [];
  const topIds = new Set(top.map((t) => t.id));
  const rest = [...upcoming.filter((i) => !topIds.has(i.id))].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  const walled = !!wall && !unlocked && rest.length > 3;
  const pages = walled ? 1 : Math.max(1, Math.ceil(rest.length / PER_PAGE));
  const current = Math.min(page, pages);
  const visible = walled ? rest.slice(0, 3) : rest.slice((current - 1) * PER_PAGE, current * PER_PAGE);
  const behind = walled ? rest.slice(3, 5) : [];

  function change(key: string, v: string) { setValues((old) => ({ ...old, [key]: v })); setPage(1); }
  function clearAll() { setSearch(""); setValues(Object.fromEntries(filters.map((f) => [f.key, ""]))); setPage(1); }
  function goPage(p: number) { setPage(p); document.getElementById("sn-results")?.scrollIntoView({ behavior: "smooth", block: "start" }); }


  return (
    <div className="sn-page">
      <DirHeading title={title} intro={intro} hero={hero} />

      <div className="sn-wrap pb-16">
        {tabs && (
          <div className="flex gap-7 border-b border-[var(--sn-line)] mb-5" role="tablist">
            {tabs.list.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => { setTab(t.key); setPage(1); }}
                className={`pb-3 -mb-px font-bold border-b-[3px] ${tab === t.key ? "border-[var(--sn-red)] text-primary" : "border-transparent text-muted hover:text-primary"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        <FilterToolbar
          nounPlural={nounPlural}
          search={search}
          onSearch={(v) => { setSearch(v); setPage(1); }}
          placeholder={searchPlaceholder}
          filters={filters}
          values={values}
          onChange={change}
          filtersOpen={filtersOpen}
          onToggleFilters={() => setFiltersOpen(!filtersOpen)}
        />

        {aboveResults}

        {top.length > 0 && current === 1 && (
          <section className="mt-8">
            <h2 className="sn-h text-[1.5rem] mb-4">{featuredTitle || `Featured ${nounPlural}`}</h2>
            <div className="sn-cards">{top.map((l) => <GridCard key={l.id} l={l} />)}</div>
          </section>
        )}

        <div className="sn-summary" id="sn-results">
          <ResultCount
            count={upcoming.length}
            noun={noun}
            nounPlural={nounPlural}
            extra={pages > 1 && <span className="text-muted font-normal"> · Page {current} of {pages}</span>}
            onReset={hasFilters ? clearAll : undefined}
          />
          <div className="sn-options" role="group" aria-label="Result view">
            <button type="button" className="sn-view" aria-pressed={view === "list"} aria-label="List view" onClick={() => setView("list")}><Icon name="list" size={20} /></button>
            <button type="button" className="sn-view" aria-pressed={view === "grid"} aria-label="Grid view" onClick={() => setView("grid")}><Icon name="grid" size={20} /></button>
          </div>
        </div>

        {upcoming.length === 0 ? (
          <div className="sn-emptystate">
            <h2>{hasFilters ? `No ${past.length ? "upcoming " : ""}${nounPlural} match your search` : `No ${activeTab?.label.toLowerCase() || "upcoming"} ${nounPlural} right now.`}</h2>
            {hasFilters && <p>Try a nearby city, another state or fewer filters.</p>}
            {hasFilters && <button type="button" className="sn-btn sn-secondary" onClick={clearAll}>Clear all filters</button>}
          </div>
        ) : view === "grid" ? (
          <div className="sn-cards">{visible.map((l) => <GridCard key={l.id} l={l} />)}</div>
        ) : (
          <div className="sn-results">{visible.map((l) => <RowCard key={l.id} l={l} extra={rowExtra?.(l)} />)}</div>
        )}

        {walled && (
          <div className="relative mt-3">
            <div className="sn-results sw-behind" aria-hidden="true">{behind.map((l) => <RowCard key={l.id} l={{ ...l, href: "#" }} />)}</div>
            <SignupWall total={upcoming.length} noun={upcoming.length === 1 ? "result" : "results"} />
          </div>
        )}

        {pages > 1 && (
          <nav className="sn-pager" aria-label="Pages">
            <button type="button" disabled={current === 1} onClick={() => goPage(current - 1)} aria-label="Previous page">‹</button>
            {pageList(current, pages).map((p, i) =>
              p === 0 ? <span key={`gap${i}`}>…</span> : (
                <button key={p} type="button" aria-current={p === current ? "page" : undefined} onClick={() => goPage(p)}>{p}</button>
              ),
            )}
            <button type="button" disabled={current === pages} onClick={() => goPage(current + 1)} aria-label="Next page">›</button>
          </nav>
        )}

        {past.length > 0 && (
          <details className="sn-past">
            <summary><span className="sn-h">Past events.</span> <span className="sn-past-count">({past.length})</span></summary>
            {view === "grid" ? (
              <div className="sn-cards mt-4">{past.map((l) => <GridCard key={l.id} l={l} />)}</div>
            ) : (
              <div className="sn-results mt-2">{past.map((l) => <RowCard key={l.id} l={l} extra={rowExtra?.(l)} />)}</div>
            )}
          </details>
        )}

        {belowResults}
        <div className="mt-12"><AnytimeInlineCTA /></div>
      </div>
      <ListCTA />
      <div className="h-16" />
    </div>
  );
}

/** 1 … 4 5 6 … 20 (0 marks a gap). */
function pageList(current: number, total: number): number[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: number[] = [];
  sorted.forEach((p, i) => { if (i && p - sorted[i - 1] > 1) out.push(0); out.push(p); });
  return out;
}

/** Unique sorted non-empty values of a field. */
export function uniq(list: (string | null | undefined)[]): string[] {
  return [...new Set(list.filter((x): x is string => !!x && !!x.trim()))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function searchText(...parts: (string | null | undefined)[]) {
  return parts.filter(Boolean).join(" ").toLowerCase();
}

/** Build a directory item from a listing record (real fields only). */
export function dirItem(
  r: { id: string; slug: string; name?: string; city?: string; state?: string; description?: string | null; featured?: boolean; logo?: string; teamPhoto?: string; imageUrl?: string; useDirectoryArt?: boolean },
  o: {
    path: string; kind: string; icon: string; facts: (string | null | undefined)[]; values: Record<string, string | null | undefined>; extraText?: (string | null | undefined)[]; name?: string;
    /** Let the search box match the description too (resource lists: podcasts, groups, books ...). */
    searchDescription?: boolean;
  },
): DirItem {
  const name = o.name || r.name || "";
  return {
    id: r.id,
    href: `/${o.path}/${r.slug}`,
    name,
    kind: o.kind,
    place: [r.city, r.state].filter(Boolean).join(", "),
    facts: o.facts.filter(Boolean).slice(0, 3),
    snippet: plainSnippet(r.description),
    image: r.teamPhoto || r.imageUrl,
    logo: r.logo,
    featured: !!r.featured,
    icon: o.icon,
    artFallback: r.useDirectoryArt === true,
    text: searchText(name, r.city, r.state, ...(o.extraText || []), o.searchDescription ? plainText(r.description) : ""),
    values: o.values,
  };
}

function plainText(html?: string | null) {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

function plainSnippet(html?: string | null) {
  const t = plainText(html);
  if (!t) return "";
  const w = t.split(" ");
  return w.length > 30 ? w.slice(0, 30).join(" ") + "…" : t;
}

export const GENDERS = ["Boys", "Girls", "Coed"];
export const CLUB_LEVELS = ["MLS Next Pro Pathway", "MLS NEXT", "MLS NEXT 2", "Girls Academy", "ECNL", "ECNL Regional League (ECRL)", "Elite 64", "USL Academy", "Aspire", "NPL", "USYS National League", "DPL", "EDP", "SCCL", "State League", "Regional League", "Club Travel", "Rec Select", "Recreational / Grassroots"];
