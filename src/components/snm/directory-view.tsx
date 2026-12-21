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

export type DirItem = CardListing & {
  id: string;
  /** Lower-cased text the search box matches against. */
  text: string;
  /** Field values used by the filters (key -> value). */
  values: Record<string, string | null | undefined>;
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

function DirectoryFallback({ title, intro, items, nounPlural }: DirectoryProps) {
  return (
    <div className="sn-page">
      <div className="sn-wrap sn-heading">
        <Crumbs items={[[title]]} />
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>
      <div className="sn-wrap pb-16">
        <h2 className="sr-only">All {nounPlural}</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => (
            <li key={it.id}><a href={it.href} className="font-semibold text-primary hover:underline">{it.name}</a>{it.place ? <span className="text-muted"> · {it.place}</span> : null}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function DirectoryViewInner({
  title, intro, items, filters, noun, nounPlural, featuredTitle, tabs, searchPlaceholder, aboveResults, belowResults, rowExtra,
}: DirectoryProps) {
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
  const featured = useMemo(() => {
    const f = filtered.filter((i) => i.featured);
    if (!shuffle) return f;
    return [...f].map((x, i) => ({ x, r: Math.sin((i + 1) * shuffle * 9973) })).sort((a, b) => a.r - b.r).map((o) => o.x);
  }, [filtered, shuffle]);
  const top = !hasFilters ? featured.slice(0, 3) : [];
  const topIds = new Set(top.map((t) => t.id));
  const rest = [...filtered.filter((i) => !topIds.has(i.id))].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  const pages = Math.max(1, Math.ceil(rest.length / PER_PAGE));
  const current = Math.min(page, pages);
  const visible = rest.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  function change(key: string, v: string) { setValues((old) => ({ ...old, [key]: v })); setPage(1); }
  function clearAll() { setSearch(""); setValues(Object.fromEntries(filters.map((f) => [f.key, ""]))); setPage(1); }
  function goPage(p: number) { setPage(p); document.getElementById("sn-results")?.scrollIntoView({ behavior: "smooth", block: "start" }); }

  const optionsOf = (f: FilterDef) => f.options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
  const activeChips = filters.filter((f) => values[f.key]).map((f) => ({
    key: f.key, label: optionsOf(f).find((o) => o.value === values[f.key])?.label || values[f.key],
  }));

  return (
    <div className="sn-page">
      <div className="sn-wrap sn-heading">
        <Crumbs items={[[title]]} />
        <h1>{title}</h1>
        {intro && <p>{intro}</p>}
      </div>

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

        <form className="sn-toolbar" role="search" onSubmit={(e) => e.preventDefault()}>
          <div className="sn-findbox">
            <div className="sn-searchshell">
              <label className="sn-entry">
                <Icon name="search" size={20} />
                <span className="sn-sr">Search {nounPlural}</span>
                <input type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder={searchPlaceholder || "Search by name, city or state"} />
              </label>
            </div>
          </div>
          {filters.length > 0 && (
            <button type="button" className="sn-btn sn-secondary sn-filtertoggle" aria-expanded={filtersOpen} aria-controls="sn-filters" onClick={() => setFiltersOpen(!filtersOpen)}>
              <Icon name="sliders" size={18} /> Filters{activeChips.length ? ` (${activeChips.length})` : ""}
            </button>
          )}
          <div id="sn-filters" className={`sn-filters ${filtersOpen ? "sn-open" : ""}`}>
            {filters.map((f) => (
              <label key={f.key} className="sn-choose">
                <span className="sn-sr">{f.label}</span>
                <select value={values[f.key] || ""} onChange={(e) => change(f.key, e.target.value)}>
                  <option value="">{f.allLabel}</option>
                  {optionsOf(f).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <Icon name="chevron-down" size={16} />
              </label>
            ))}
            {hasFilters && <button type="button" className="sn-reset" onClick={clearAll}>Clear all</button>}
          </div>
        </form>

        {activeChips.length > 0 && (
          <div className="sn-activefilters">
            {activeChips.map((c) => (
              <button key={c.key} type="button" onClick={() => change(c.key, "")} aria-label={`Remove filter ${c.label}`}>
                {c.label} <Icon name="x" size={15} />
              </button>
            ))}
          </div>
        )}

        {aboveResults}

        {top.length > 0 && current === 1 && (
          <section className="mt-8">
            <h2 className="sn-h text-[1.5rem] mb-4">{featuredTitle || `Featured ${nounPlural}`}</h2>
            <div className="sn-cards">{top.map((l) => <GridCard key={l.id} l={l} />)}</div>
          </section>
        )}

        <div className="sn-summary" id="sn-results">
          <strong>
            {filtered.length} {filtered.length === 1 ? noun : nounPlural}
            {pages > 1 && <span className="text-muted font-normal"> · Page {current} of {pages}</span>}
          </strong>
          <div className="sn-options" role="group" aria-label="Result view">
            <button type="button" className="sn-view" aria-pressed={view === "list"} aria-label="List view" onClick={() => setView("list")}><Icon name="list" size={20} /></button>
            <button type="button" className="sn-view" aria-pressed={view === "grid"} aria-label="Grid view" onClick={() => setView("grid")}><Icon name="grid" size={20} /></button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="sn-emptystate">
            <h2>No {nounPlural} match your search</h2>
            <p>Try a nearby city, another state or fewer filters.</p>
            {hasFilters && <button type="button" className="sn-btn sn-secondary" onClick={clearAll}>Clear all filters</button>}
          </div>
        ) : view === "grid" ? (
          <div className="sn-cards">{visible.map((l) => <GridCard key={l.id} l={l} />)}</div>
        ) : (
          <div className="sn-results">{visible.map((l) => <RowCard key={l.id} l={l} extra={rowExtra?.(l)} />)}</div>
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
  o: { path: string; kind: string; icon: string; facts: (string | null | undefined)[]; values: Record<string, string | null | undefined>; extraText?: (string | null | undefined)[]; name?: string },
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
    text: searchText(name, r.city, r.state, ...(o.extraText || [])),
    values: o.values,
  };
}

function plainSnippet(html?: string | null) {
  if (!html) return "";
  const t = html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  const w = t.split(" ");
  return w.length > 30 ? w.slice(0, 30).join(" ") + "…" : t;
}

export const GENDERS = ["Boys", "Girls", "Coed"];
export const CLUB_LEVELS = ["MLS Next Pro Pathway", "MLS NEXT", "MLS NEXT 2", "Girls Academy", "ECNL", "ECNL Regional League (ECRL)", "Elite 64", "USL Academy", "Aspire", "NPL", "USYS National League", "DPL", "EDP", "SCCL", "State League", "Regional League", "Club Travel", "Rec Select", "Recreational / Grassroots"];
