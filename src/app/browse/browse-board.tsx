"use client";

// /browse (MyGuestPlayers redesign, Neil 2026-12-19): navy banner, Teams / Players / All listings tabs,
// a search box with Location, Age group, Gender and Position filters, a sort menu and listing cards.
// Tab, filters and sort live in the URL (tab, state, age, gender, position, from, to, q, sort) so links share.
import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { GENDERS, POSITIONS, matchesPosition } from "@/lib/guest-community";
import type { BoardItem } from "@/app/guest-play/board";
import { MgpIcon } from "@/components/mgp/mgp-icon";
import { MgpBanner, MgpCards, MgpEmpty } from "@/components/mgp/mgp-cards";

export const BROWSE_TABS = [
  { id: "teams", label: "Teams" },
  { id: "players", label: "Players" },
  { id: "all", label: "All listings" },
] as const;
type Tab = (typeof BROWSE_TABS)[number]["id"];

const COPY: Record<Tab, [string, string]> = {
  teams: ["Find a team", "Teams looking for guest players for tournaments, showcases and trips."],
  players: ["Find guest players", "Players open to guest play, by age, location and position."],
  all: ["All listings", "Team openings and player listings in one place, newest first."],
};
const PAGE = 24;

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

export function BrowseBoard({ items, states, ages }: { items: BoardItem[]; states: string[]; ages: string[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  return <BrowseBoardView items={items} states={states} ages={ages} params={params} set={set} limit={PAGE} />;
}

/** Default tab, no filters, without reading the URL: the server-rendered Suspense fallback so every
 *  listing is in the page HTML for search engines; BrowseBoard takes over in the browser (Neil, 2026-12-17). */
export function BrowseBoardStatic({ items, states, ages }: { items: BoardItem[]; states: string[]; ages: string[] }) {
  return <BrowseBoardView items={items} states={states} ages={ages} params={new URLSearchParams()} set={() => {}} limit={0} />;
}

function Select({ label, value, onChange, options, empty }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; empty: string }) {
  return (
    <label className="mg-select">
      <span>
        <span className="mg-fieldname">{label}</span>
        <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{empty}</option>
          {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </select>
      </span>
      <MgpIcon name="chevron-down" size={16} />
    </label>
  );
}

function BrowseBoardView({ items, states, ages, params, set, limit }: { items: BoardItem[]; states: string[]; ages: string[]; params: Pick<URLSearchParams, "get">; set: (patch: Record<string, string>) => void; limit: number }) {
  const tabParam = params.get("tab");
  const tab: Tab = tabParam === "players" || tabParam === "all" ? tabParam : "teams";
  const state = params.get("state") || "";
  const age = params.get("age") || "";
  const gender = params.get("gender") || "";
  const position = params.get("position") || "";
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const q = params.get("q") || "";
  const sortParam = params.get("sort") || "";
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shownCount, setShownCount] = useState(limit);

  const shown = items
    .filter((i) => tab === "all" || (tab === "teams" ? i.kind === "team" : i.kind === "player"))
    .filter((i) => !state || i.region.toLowerCase() === state.toLowerCase() || i.location.toLowerCase().includes(state.toLowerCase()))
    .filter((i) => !age || (i.ageGroups?.length ? i.ageGroups.includes(age) : i.ageGroup === age))
    .filter((i) => !gender || i.gender === gender || i.gender === "Coed")
    .filter((i) => !position || matchesPosition(i.position, position))
    .filter((i) => inDates(i, from, to))
    .filter((i) => !q || q.toLowerCase().split(/\s+/).every((w) => `${i.title} ${i.meta} ${i.location} ${i.blurb || ""}`.toLowerCase().includes(w)));
  // Sort: Recent posts (All tab default), Soonest date, Name A–Z. Teams keep the board order by default.
  const sort = sortParam || (tab === "all" ? "recent" : "featured");
  if (sort === "recent") shown.sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  else if (sort === "date") shown.sort((a, b) => (a.startDate || a.endDate || "9999").localeCompare(b.startDate || b.endDate || "9999"));
  else if (sort === "az") shown.sort((a, b) => a.title.localeCompare(b.title));
  const filtering = !!(state || age || gender || position || from || to || q);
  const activeFilters = [state, age, gender, position].filter(Boolean).length;
  const reset = () => set({ state: "", age: "", gender: "", position: "", from: "", to: "", q: "" });
  const list = limit ? shown.slice(0, shownCount) : shown;
  const [title, text] = COPY[tab];

  return (
    <>
      <MgpBanner title={title} text={text}
        action={<a className="mg-btn mg-secondary" href="#alerts"><MgpIcon name="bell" size={18} />Get alerts</a>} />
      <div className="mg-wrap mg-page mg-dir">
        <nav className="mg-seg" aria-label="Listing type">
          {BROWSE_TABS.map((t) => (
            <a key={t.id} href={`/browse?tab=${t.id}`} aria-current={tab === t.id ? "page" : undefined}
              onClick={(e) => { e.preventDefault(); setShownCount(limit); set({ tab: t.id, sort: "" }); }}>{t.label}</a>
          ))}
        </nav>
        <div className="mg-filters mg-panel" role="search">
          <div className="mg-filtertop">
            <label className="mg-searchbox">
              <MgpIcon name="search" size={19} />
              <input type="search" aria-label="Search listings" placeholder="Search listings" value={q} onChange={(e) => set({ q: e.target.value })} />
            </label>
            <button type="button" className="mg-btn mg-secondary mg-showfilters" aria-controls="mg-morefilters" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((o) => !o)}>
              <MgpIcon name="sliders-horizontal" size={17} />Filters{activeFilters ? ` (${activeFilters})` : ""}
            </button>
          </div>
          <div id="mg-morefilters" className={`mg-morefilters ${filtersOpen ? "mg-open" : ""}`}>
            <Select label="Location" value={state} onChange={(v) => set({ state: v })} options={states.map((s) => [s, s])} empty="All states" />
            <Select label="Age group" value={age} onChange={(v) => set({ age: v })} options={ages.map((a) => [a, /^\d{4}$/.test(a) ? `Born ${a}` : a])} empty="All ages" />
            <Select label="Gender" value={gender} onChange={(v) => set({ gender: v })} options={GENDERS.map((g) => [g, g])} empty="Any" />
            <Select label="Position" value={position} onChange={(v) => set({ position: v })} options={POSITIONS.filter((p) => p !== "Any position").map((p) => [p, p])} empty="Any position" />
            {filtersOpen && (
              <div className="mg-factions">
                <button type="button" className="mg-reset" onClick={reset}>Reset</button>
                <button type="button" className="mg-btn mg-navy" onClick={() => setFiltersOpen(false)}>See results</button>
              </div>
            )}
          </div>
        </div>

        <div className="mg-listbar">
          <h2 aria-live="polite">{shown.length} {shown.length === 1 ? "listing" : "listings"}</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {filtering && <button type="button" className="mg-reset" onClick={reset}>Clear filters</button>}
            <label className="mg-sort">
              <span>Sort by</span>
              <select aria-label="Sort by" value={sort} onChange={(e) => set({ sort: e.target.value })}>
                {tab !== "all" && <option value="featured">Featured</option>}
                <option value="recent">Recent posts</option>
                <option value="date">Soonest date</option>
                <option value="az">Name A–Z</option>
              </select>
              <MgpIcon name="chevron-down" size={15} />
            </label>
          </div>
        </div>

        {shown.length === 0 ? (
          filtering
            ? <MgpEmpty title="No matches found" text="Try a different age group or widen your search." cta="Clear filters" onReset={reset} />
            : <MgpEmpty title="No listings yet" text="Be the first to post one." />
        ) : (
          <MgpCards items={list} showPlayerTag={tab === "all"} eagerFirst={3} />
        )}
        {limit > 0 && shown.length > list.length && (
          <div className="mg-more"><button type="button" className="mg-btn mg-secondary" onClick={() => setShownCount((n) => n + PAGE)}>Show more</button></div>
        )}
      </div>
    </>
  );
}

