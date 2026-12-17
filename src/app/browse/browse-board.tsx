"use client";

// /browse: one board with tabs (Teams needing players / Players looking for teams / All)
// and shared filters. Tab and filters live in the URL so links are shareable.
import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AGE_GROUPS, GENDERS } from "@/lib/guest-community";
import { FollowButton } from "@/components/mgp/follow-button";
import type { BoardItem } from "@/app/guest-play/board";

export const BROWSE_TABS = [
  { id: "teams", label: "Teams needing players" },
  { id: "players", label: "Players looking for teams" },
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
  const tabParam = params.get("tab");
  const tab: Tab = tabParam === "players" || tabParam === "all" ? tabParam : "teams";
  const state = params.get("state") || "";
  const age = params.get("age") || "";
  const gender = params.get("gender") || "";
  const from = params.get("from") || "";
  const to = params.get("to") || "";

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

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
    .filter((i) => inDates(i, from, to));
  if (tab === "all") shown.sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  const filtering = !!(state || age || gender || from || to);

  return (
    <div>
      <div role="tablist" aria-label="Browse" className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
        {BROWSE_TABS.map((t) => (
          <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} onClick={() => set({ tab: t.id })}
            className={`rounded-full px-4 py-2 text-[15px] font-bold ${tab === t.id ? "bg-primary text-white" : "border border-gray-300 text-primary hover:border-primary"}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 lg:grid-cols-5 gap-x-3 gap-y-2">
        <div>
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
        <div>
          <label htmlFor="b-from" className={lbl}>Dates from</label>
          <input id="b-from" type="date" value={from} onChange={(e) => set({ from: e.target.value })} className={select} />
        </div>
        <div>
          <label htmlFor="b-to" className={lbl}>to</label>
          <input id="b-to" type="date" value={to} min={from || undefined} onChange={(e) => set({ to: e.target.value })} className={select} />
        </div>
      </div>

      <p className="mt-4 text-[15px] text-muted" aria-live="polite">
        {shown.length === 1 ? "1 listing" : `${shown.length} listings`}
        {filtering && <> · <button type="button" className="font-bold text-accent hover:underline" onClick={() => set({ state: "", age: "", gender: "", from: "", to: "" })}>Clear filters</button></>}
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
              <a href={item.href} className="group flex flex-1 min-w-0 items-center justify-between gap-4 py-4 pl-0.5 pr-2">
                <span className="min-w-0">
                  {tab === "all" && (
                    <span className={`mb-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white ${item.kind === "team" ? "bg-primary" : "bg-accent"}`}>
                      {item.kind === "team" ? "Team" : "Player"}
                    </span>
                  )}
                  <span className="block text-lg sm:text-[21px] font-bold leading-snug text-primary group-hover:text-accent">{item.title}</span>
                  {item.meta && <span className="mt-1 block text-[15px] sm:text-[17px] text-muted">{item.meta}</span>}
                </span>
                <svg aria-hidden="true" className="w-5 h-5 shrink-0 text-accent" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={3}><path d="M7 4l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </a>
              {item.follow && <FollowButton size="sm" listingId={item.follow.listingId} clubName={item.follow.name} signedOutHref={item.follow.href} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
