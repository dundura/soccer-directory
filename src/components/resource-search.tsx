"use client";

// Search + filters for resource pages that aren't directory listings (blog, articles, free resources).
// The page's own server-rendered content is passed as children and shows whenever nothing is typed or
// picked, so crawlers and first paint get the full page (Suspense fallback = same content). Typing or picking
// a filter swaps in a list of matches from `items`. State lives in the address bar (?search=, ?topic= ...).
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { FilterToolbar, ResultCount, type ToolbarFilter } from "@/components/snm/filter-toolbar";

export type ResourceItem = {
  id: string;
  href: string;
  title: string;
  excerpt?: string;
  image?: string | null;
  /** Small label over the title, e.g. "Ebook" or the article topic. */
  kind?: string;
  /** Line under the excerpt, e.g. "Dec 3, 2026 · 5 min read". */
  meta?: string;
  external?: boolean;
  /** Lower-cased text the search box matches (title, excerpt, topics ...). */
  text: string;
  /** Filter key -> the item's values (an item can have several topics). */
  values: Record<string, string[]>;
};

type Props = {
  items: ResourceItem[];
  filters: ToolbarFilter[];
  noun: string;
  nounPlural: string;
  placeholder?: string;
  children: ReactNode;
  className?: string;
  /** Width/padding for the bar and the match list only; the page content (children) keeps its own layout. */
  innerClassName?: string;
};

export function ResourceSearch(props: Props) {
  return (
    <Suspense fallback={<Shell {...props} />}>
      <Inner {...props} />
    </Suspense>
  );
}

/** Server/first-paint version: same bar (empty) and the page's full content. */
function Shell({ items, filters, noun, nounPlural, placeholder, children, className, innerClassName }: Props) {
  return (
    <div className={className}>
      <div className={`snm-site ${innerClassName || ""}`}>
        <FilterToolbar nounPlural={nounPlural} search="" onSearch={() => {}} placeholder={placeholder} filters={filters}
          values={{}} onChange={() => {}} filtersOpen={false} onToggleFilters={() => {}} />
        <div className="sn-summary"><ResultCount count={items.length} noun={noun} nounPlural={nounPlural} /></div>
      </div>
      {children}
    </div>
  );
}

function Inner({ items, filters, noun, nounPlural, placeholder, children, className, innerClassName }: Props) {
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("search") || params.get("q") || "");
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(filters.map((f) => [f.key, params.get(f.key) || ""])));
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const qs = new URLSearchParams(window.location.search);
    const set = (k: string, v: string) => (v ? qs.set(k, v) : qs.delete(k));
    set("search", search.trim());
    qs.delete("q");
    for (const f of filters) set(f.key, values[f.key] || "");
    const next = window.location.pathname + (qs.toString() ? "?" + qs : "") + window.location.hash;
    if (next !== window.location.pathname + window.location.search + window.location.hash) window.history.replaceState(window.history.state, "", next);
  }, [search, values, filters]);

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const active = words.length > 0 || Object.values(values).some(Boolean);
  const matches = useMemo(() => items.filter((it) => {
    if (words.length && !words.every((w) => it.text.includes(w))) return false;
    for (const f of filters) {
      const v = values[f.key];
      if (v && !(it.values[f.key] || []).includes(v)) return false;
    }
    return true;
  }), [items, filters, values, words.join(" ")]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => { setSearch(""); setValues(Object.fromEntries(filters.map((f) => [f.key, ""]))); };

  return (
    <div className={className}>
      <div className={`snm-site ${innerClassName || ""}`}>
        <FilterToolbar nounPlural={nounPlural} search={search} onSearch={setSearch} placeholder={placeholder} filters={filters}
          values={values} onChange={(k, v) => setValues((old) => ({ ...old, [k]: v }))}
          filtersOpen={filtersOpen} onToggleFilters={() => setFiltersOpen(!filtersOpen)} />
        <div className="sn-summary">
          <ResultCount count={active ? matches.length : items.length} noun={noun} nounPlural={nounPlural} onReset={active ? reset : undefined} />
        </div>
      </div>
      {!active ? children : matches.length === 0 ? (
        <div className={`snm-site ${innerClassName || ""}`}>
          <div className="sn-emptystate">
            <h2>No {nounPlural} match your search</h2>
            <p>Try another word or fewer filters.</p>
            <button type="button" className="sn-btn sn-secondary" onClick={reset}>Reset</button>
          </div>
        </div>
      ) : (
        <ul className={`grid gap-3 sm:grid-cols-2 ${innerClassName || ""}`}>
          {matches.map((it) => <ResultCard key={it.id} it={it} />)}
        </ul>
      )}
    </div>
  );
}

function ResultCard({ it }: { it: ResourceItem }) {
  return (
    <li>
      <a href={it.href} {...(it.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className="flex h-full gap-4 rounded-xl border border-slate-200 bg-white p-3 hover:border-[#0f3154] hover:shadow-sm transition">
        {it.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={it.image} alt="" loading="lazy" decoding="async" className="h-20 w-28 flex-shrink-0 rounded-lg object-cover bg-slate-100" />
        ) : (
          <span aria-hidden="true" className="h-20 w-28 flex-shrink-0 rounded-lg bg-gradient-to-br from-[#0f3154] to-[#1a4a7a]" />
        )}
        <span className="min-w-0 flex-1">
          {it.kind && <span className="block text-xs font-bold uppercase tracking-wide text-[#dc373e]">{it.kind}</span>}
          <span className="block font-bold leading-snug text-[#0f3154]">{it.title}</span>
          {it.excerpt && <span className="mt-1 block text-sm text-slate-600 line-clamp-2">{it.excerpt}</span>}
          {it.meta && <span className="mt-1 block text-xs text-slate-500">{it.meta}</span>}
        </span>
      </a>
    </li>
  );
}
