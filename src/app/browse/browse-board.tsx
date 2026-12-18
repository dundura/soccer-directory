"use client";

// /browse: one board with tabs (Teams needing players / Players looking for teams / All)
// and shared filters. Tab and filters live in the URL so links are shareable.
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AGE_GROUPS, GENDERS } from "@/lib/guest-community";
import type { BoardItem } from "@/app/guest-play/board";
import { TripPill, ShowcasePill } from "@/components/mgp/mgp-ui";

export const BROWSE_TABS = [
  { id: "teams", label: "Teams" },
  { id: "players", label: "Players" },
  { id: "all", label: "All" },
] as const;
type Tab = (typeof BROWSE_TABS)[number]["id"];

const select = "w-full rounded-md border-2 border-gray-200 bg-white px-3 py-2 text-[15px] text-primary focus:outline-none focus:border-primary";
const lbl = "block text-[13px] font-bold text-primary mb-1";

/** An item with dates overlaps [from, to]; items without dates only show when no date filter is set. */
function inDates(i: BoardItem, from: string, to: string): boolean {
  if (!from && !to) return true;
  const start = i.startDate || i.endDate || "";
  const end = i.endDate || i.startDate || "";
  if (!start && !end) return false;
  if (from && end < from) return false;
  if (to && start > to) return false;
  return true;
}

export function BrowseBoard({ items }: { items: BoardItem[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  return <BrowseBoardView items={items} params={params} set={set} />;
}

/** Default tab, no filters, without reading the URL: the server-rendered Suspense fallback so the
 *  listings are in the page HTML for search engines; BrowseBoard takes over in the browser (Neil, 2026-12-17). */
export function BrowseBoardStatic({ items }: { items: BoardItem[] }) {
  return <BrowseBoardView items={items} params={new URLSearchParams()} set={() => {}} />;
}

function BrowseBoardView({ items, params, set }: { items: BoardItem[]; params: Pick<URLSearchParams, "get">; set: (patch: Record<string, string>) => void }) {
  const tabParam = params.get("tab");
  const tab: Tab = tabParam === "players" || tabParam === "all" ? tabParam : "teams";
  const state = params.get("state") || "";
  const age = params.get("age") || "";
  const gender = params.get("gender") || "";
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const q = params.get("q") || "";

  const states = useMemo(() => [...new Set(items.map((i) => i.region).filter(Boolean))].sort(), [items]);
  const ages = useMemo(() => {
    const present = new Set(items.flatMap((i) => (i.ageGroups?.length ? i.ageGroups : [i.ageGroup])).filter(Boolean));
    return AGE_GROUPS.filter((a) => present.has(a));
  }, [items]);

  const shown = items
    .filter((i) => tab === "all" || (tab === "teams" ? i.kind === "team" : i.kind === "player"))
    .filter((i) => !state || i.region.toLowerCase() === state.toLowerCase() || i.location.toLowerCase().includes(state.toLowerCase()))
    .filter((i) => !age || (i.ageGroups?.length ? i.ageGroups.includes(age) : i.ageGroup === age))
    .filter((i) => !gender || i.gender === gender || i.gender === "Coed")
    .filter((i) => inDates(i, from, to))
    .filter((i) => !q || `${i.title} ${i.meta} ${i.location} ${i.blurb || ""}`.toLowerCase().includes(q.toLowerCase()));
  if (tab === "all") shown.sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  const filtering = !!(state || age || gender || from || to || q);
  // Phones: State / Age / Gender fold into a "Filter" button so the list starts higher (Neil 2026-12-17).
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = [state, age, gender].filter(Boolean).length;

  return (
    <div>
      <div role="tablist" aria-label="Search" className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {BROWSE_TABS.map((t) => (
          <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} onClick={() => set({ tab: t.id })}
            className={`rounded-full px-4 py-2 text-[15px] font-bold ${tab === t.id ? "bg-primary text-white" : "border border-gray-300 text-primary hover:border-primary"}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex gap-2 sm:hidden">
        <button type="button" aria-expanded={filtersOpen} aria-controls="b-filters" onClick={() => setFiltersOpen((o) => !o)}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-md border-2 px-4 text-[15px] font-bold ${filtersOpen || activeFilters ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-primary"}`}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M3 6h18M7 12h10M10 18h4" /></svg>
          Filter{activeFilters ? ` (${activeFilters})` : ""}
        </button>
        <input type="search" aria-label="Search listings" placeholder="Search" value={q} onChange={(e) => set({ q: e.target.value })} className={select} />
      </div>

      <div id="b-filters" className={`mt-3 sm:mt-4 ${filtersOpen ? "grid" : "hidden"} grid-cols-2 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:flex sm:flex-wrap sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 gap-x-3 gap-y-2 [&>div]:sm:w-52`}>
        <div className="col-span-2">
          <label htmlFor="b-state" className={lbl}>State</label>
          <select id="b-state" value={state} onChange={(e) => set({ state: e.target.value })} className={select}>
            <option value="">All states</option>
            {states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="b-age" className={lbl}>Age / birth year</label>
          <select id="b-age" value={age} onChange={(e) => set({ age: e.target.value })} className={select}>
            <option value="">All ages</option>
            {ages.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="b-gender" className={lbl}>Gender</label>
          <select id="b-gender" value={gender} onChange={(e) => set({ gender: e.target.value })} className={select}>
            <option value="">Any</option>
            {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        {/* Search inline at the end of the filter row (Neil 2026-12-17). */}
        <div className="hidden sm:flex items-end">
          <input type="search" aria-label="Search listings" placeholder="Search" value={q} onChange={(e) => set({ q: e.target.value })} className={select} />
        </div>
      </div>

      <p className="mt-4 text-[15px] text-muted" aria-live="polite">
        {filtering && <><button type="button" className="font-bold text-accent hover:underline" onClick={() => set({ state: "", age: "", gender: "", from: "", to: "", q: "" })}>Clear filters</button></>}
      </p>

      {shown.length === 0 ? (
        <div className="py-8 text-primary">
          <p className="text-muted">{filtering ? "No listings match these filters." : "No listings yet."}</p>
          <a href="/guest-play/posts/new" className="mt-2 inline-block font-bold text-accent hover:underline">Post a listing</a>
        </div>
      ) : (
        <ul className="mt-2">
          {shown.map((item) => (
            <li key={item.id} className="border-b border-gray-200 flex items-center gap-2">
              <a href={item.href} className="group flex flex-1 min-w-0 items-center gap-4 py-4 pl-0.5 pr-2">
                {/* Same logo area as the home cards: their logo/photo, else the MyGuestPlayers mark. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.image || "/myguestplayers-assets/brand/ring-mark.png"} alt="" width={64} height={64} loading="lazy" className="w-16 h-16 shrink-0 rounded-xl border border-gray-200 bg-white object-contain p-1" />
                <span className="min-w-0 flex-1">
                  {tab === "all" && (
                    <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white ${item.kind === "team" ? "bg-primary" : "bg-accent"}`}>
                      {item.kind === "team" ? "Team" : "Player"}
                    </span>
                  )}
                  {item.trip && <TripPill />}{item.showcase && <ShowcasePill />}
                  <span className="block text-lg sm:text-[21px] font-bold leading-snug text-primary group-hover:text-accent">{item.title}</span>
                  {item.meta && <span className="mt-1 block text-[15px] sm:text-[17px] text-muted">{item.meta}</span>}
                </span>
                <svg aria-hidden="true" className="w-5 h-5 shrink-0 text-accent" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={3}><path d="M7 4l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
