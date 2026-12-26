"use client";

// /browse (MyGuestPlayers redesign, Neil 2026-12-19): navy banner, Teams / International trips / Players /
// All listings tabs. When and Age group up front (the parent's problem: guest play on
// my dates, for my age), then search, Gender and Position. Listings in a list on the left with the
// visitor's own state first, featured listings on the right. International trips have their own tab.
// Tab, filters and sort live in the URL (tab, age, gender, position, from, to, q, sort) so links share.
import { Fragment, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { GENDERS, matchesPosition } from "@/lib/guest-community";
import type { BoardItem } from "@/app/guest-play/board";
import { MgpIcon } from "@/components/mgp/mgp-icon";
import { MgpCards, MgpEmpty, MgpListRow } from "@/components/mgp/mgp-cards";
import { MgpTitleHero } from "@/components/mgp/mgp-ui";
import { ShareOptions } from "@/components/mgp/share";

export const BROWSE_TABS = [
  { id: "teams", label: "Opportunities" },
  { id: "trips", label: "International trips" },
  { id: "players", label: "Players" },
  { id: "all", label: "All listings" },
] as const;
type Tab = (typeof BROWSE_TABS)[number]["id"];

// Hero: title only, photo on the right (Neil 2026-12-26).
const COPY: Record<Tab, [string, string]> = {
  teams: ["Find opportunities.", "/myguestplayers-assets/v2/hero.webp"],
  trips: ["International trips.", "/myguestplayers-assets/v2/hero.webp"],
  players: ["Find guest players.", "/myguestplayers-assets/v2/teammates-1080.webp"],
  all: ["All listings.", "/myguestplayers-assets/v2/hero.webp"],
};
const PAGE = 15; // listings per page (numbered pages, Neil 2026-12-19)
const HOME_KEY = "mgp-home-state";

function inTab(i: BoardItem, tab: Tab): boolean {
  if (tab === "all") return true;
  if (tab === "players") return i.kind === "player";
  if (tab === "trips") return i.kind === "team" && !!i.trip;
  return i.kind === "team" && !i.trip;
}

/** The next 12 months as "When" choices: [YYYY-MM, "January 2027"]. */
function monthChoices(): [string, string][] {
  const now = new Date();
  return Array.from({ length: 12 }, (_, k) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + k, 1));
    return [d.toISOString().slice(0, 7), d.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })] as [string, string];
  });
}
/** "2027-01" from the listing's dates, or "9999" when it has none. */
function monthKey(i: BoardItem): string {
  return (i.startDate || i.endDate || "").slice(0, 7) || "9999";
}
function monthLabel(key: string): string {
  if (key === "9999") return "Dates to be announced";
  const [y, m] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}
function monthBounds(ym: string): [string, string] {
  const [y, m] = ym.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [`${ym}-01`, `${ym}-${String(last).padStart(2, "0")}`];
}

/** An item with dates overlaps [from, to]; items without dates only show when no date filter is set. */
function inDates(i: BoardItem, from: string, to: string): boolean {
  if (!from && !to) return true;
  if (i.ranges?.length) return i.ranges.some(([s, e]) => inDates({ ...i, ranges: undefined, startDate: s, endDate: e }, from, to));
  const start = i.startDate || i.endDate || "";
  const end = i.endDate || i.startDate || "";
  if (!start && !end) return false;
  if (from && end < from) return false;
  if (to && start > to) return false;
  return true;
}

export function BrowseBoard({ items, ages }: { items: BoardItem[]; ages: string[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    if (!("page" in patch)) next.delete("page"); // any filter, tab or sort change goes back to page 1
    next.delete("posted"); // the "Your post is live." note shows only right after posting
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  return <BrowseBoardView items={items} ages={ages} params={params} set={set} limit={PAGE} />;
}

/** Default tab, no filters, without reading the URL: the server-rendered Suspense fallback so every
 *  listing is in the page HTML for search engines; BrowseBoard takes over in the browser (Neil, 2026-12-17). */
export function BrowseBoardStatic({ items, ages }: { items: BoardItem[]; ages: string[] }) {
  return <BrowseBoardView items={items} ages={ages} params={new URLSearchParams()} set={() => {}} limit={0} />;
}

/** Right after a new Quick Post (?posted=<id>, Neil 2026-12-25): "Your post is live." with share buttons
 *  and a link to the post. Close (or any filter change) hides it. */
function PostedNote({ id, items, onClose }: { id: string; items: BoardItem[]; onClose: () => void }) {
  const path = `/quick-posts/${id}`;
  const title = items.find((i) => i.id === `quick-${id}`)?.title || "My guest play post";
  return (
    <section aria-labelledby="posted-heading" className="mb-6 rounded-xl border-2 border-green-600/30 bg-green-50 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="posted-heading" className="text-xl sm:text-2xl font-bold text-primary">Your post is live.</h2>
        <button type="button" onClick={onClose} className="text-sm font-bold text-muted hover:text-primary">Close</button>
      </div>
      <p className="mt-1 mb-4 text-[16px] text-primary">Share it so the right families and coaches see it. <a href={path} className="font-bold text-accent hover:underline">View your post</a></p>
      <ShareOptions path={path} title={title} />
    </section>
  );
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

function BrowseBoardView({ items, ages, params, set, limit }: { items: BoardItem[]; ages: string[]; params: Pick<URLSearchParams, "get">; set: (patch: Record<string, string>) => void; limit: number }) {
  const tabParam = params.get("tab");
  const tab: Tab = tabParam === "players" || tabParam === "all" || tabParam === "trips" ? tabParam : "teams";
  const age = params.get("age") || "";
  const gender = params.get("gender") || "";
  const position = params.get("position") || "";
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const q = params.get("q") || "";
  const sortParam = params.get("sort") || "";
  // The visitor's home state: the last state they picked, else their location (US only). Their state's
  // listings are listed first; nothing is filtered out.
  const [homeState, setHomeState] = useState("");
  useEffect(() => {
    if (!limit) return;
    let saved = "";
    try { saved = localStorage.getItem(HOME_KEY) || ""; } catch {}
    if (saved) { setHomeState(saved); return; }
    fetch("/api/mgp-geo").then((r) => r.json()).then((d: { state?: string }) => { if (d.state) setHomeState(d.state); }).catch(() => {});
  }, [limit]);
  const months = monthChoices();
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [monthMore, setMonthMore] = useState<Record<string, number>>({});
  const toggleMonth = (k: string) => setClosed((prev) => { const next = new Set(prev); if (next.has(k)) next.delete(k); else next.add(k); return next; });
  const when = months.find(([ym]) => { const [f, t] = monthBounds(ym); return f === from && t === to; })?.[0] || "";
  const pickWhen = (ym: string) => { const [f, t] = ym ? monthBounds(ym) : ["", ""]; set({ from: f, to: t }); };

  const shown = items
    .filter((i) => inTab(i, tab))
    .filter((i) => !age || (i.ageGroups?.length ? i.ageGroups.includes(age) : i.ageGroup === age))
    .filter((i) => !gender || i.gender === gender || i.gender === "Coed")
    .filter((i) => !position || matchesPosition(i.position, position))
    .filter((i) => inDates(i, from, to))
    .filter((i) => !q || q.toLowerCase().split(/\s+/).every((w) => `${i.title} ${i.meta} ${i.location} ${i.blurb || ""} ${i.frame ? Object.values(i.frame).join(" ") : ""}`.toLowerCase().includes(w)));
  // Sort: Recent posts (All tab default), Soonest date, Name A–Z. Teams keep the board order by default.
  // Opportunities and trips: soonest date first with month dividers (Neil 2026-12-19). Players: featured.
  const sort = sortParam || (tab === "all" ? "recent" : tab === "players" ? "featured" : "date");
  if (sort === "recent") shown.sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  else if (sort === "date") shown.sort((a, b) => (a.startDate || a.endDate || "9999").localeCompare(b.startDate || b.endDate || "9999"));
  else if (sort === "az") shown.sort((a, b) => a.title.localeCompare(b.title));
  const isHome = (i: BoardItem) => !!homeState && (i.region.toLowerCase() === homeState.toLowerCase() || i.location.toLowerCase().includes(homeState.toLowerCase()));
  const byMonth = sort === "date";
  const homeFirst = !byMonth && tab !== "trips" && !!homeState && shown.some(isHome);
  if (homeFirst) shown.sort((a, b) => Number(isHome(b)) - Number(isHome(a)));
  // By month: the visitor's state first inside each month.
  if (byMonth && homeState) shown.sort((a, b) => monthKey(a).localeCompare(monthKey(b)) || Number(isHome(b)) - Number(isHome(a)));
  const filtering = !!(age || gender || position || from || to || q);
  const reset = () => set({ state: "", age: "", gender: "", position: "", from: "", to: "", q: "" });
  const pages = limit && !byMonth ? Math.max(1, Math.ceil(shown.length / limit)) : 1;
  const page = Math.min(pages, Math.max(1, parseInt(params.get("page") || "1", 10) || 1));
  const list = limit && !byMonth ? shown.slice((page - 1) * limit, page * limit) : shown;
  // By month: 6 per month, then "Show more" for that month (Neil 2026-12-19).
  const MONTH_SHOW = 6;
  const posInMonth = new Map<string, number>();
  const rank = list.map((i) => { const k = monthKey(i); const n = posInMonth.get(k) || 0; posInMonth.set(k, n + 1); return n; });
  const goPage = (n: number) => { set({ page: n > 1 ? String(n) : "" }); document.getElementById("mg-results")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const [title, heroImg] = COPY[tab];
  // Right column: featured listings for this tab first, topped up with upcoming listings that have a photo.
  const tabItems = items.filter((i) => !i.past && inTab(i, tab));
  const featured = [...tabItems.filter((i) => i.featured), ...tabItems.filter((i) => !i.featured && i.image && !i.logo && !i.avatar)].slice(0, 4);
  const homeCount = homeFirst ? list.filter(isHome).length : 0;
  const postedParam = params.get("posted") || "";
  const posted = limit > 0 && /^[0-9a-f-]{36}$/i.test(postedParam) ? postedParam : "";

  return (
    <>
      <MgpTitleHero title={title} image={heroImg} />
      <div className="mg-wrap mg-page mg-dir">
        {posted && <PostedNote id={posted} items={items} onClose={() => set({ posted: "" })} />}
        <nav className="mg-seg" aria-label="Listing type">
          {BROWSE_TABS.map((t) => (
            <a key={t.id} href={`/browse?tab=${t.id}`} aria-current={tab === t.id ? "page" : undefined}
              onClick={(e) => { e.preventDefault(); set({ tab: t.id, sort: "" }); }}>{t.label}</a>
          ))}
        </nav>
        {/* One line: When, Age group, Gender, search. State filter removed (Neil 2026-12-23); the visitor's
            state is still listed first. */}
        <div className="mg-filters mg-panel mg-oneline" role="search">
          <Select label="When" value={when} onChange={pickWhen} options={months} empty="Any date" />
          <Select label="Age group" value={age} onChange={(v) => set({ age: v })} options={ages.map((a) => [a, /^\d{4}$/.test(a) ? `Born ${a}` : a])} empty="All ages" />
          <Select label="Gender" value={gender} onChange={(v) => set({ gender: v })} options={GENDERS.map((g) => [g, g])} empty="Any" />
          <label className="mg-searchbox">
            <MgpIcon name="search" size={19} />
            <input type="search" aria-label="Search listings" placeholder="Search team, club or event" value={q} onChange={(e) => set({ q: e.target.value })} />
          </label>
        </div>

        <div className="mg-browsecols">
          <div>
        <div className="mg-listbar">
          <h2 id="mg-results" aria-live="polite">{shown.length} {shown.length === 1 ? "listing" : "listings"}{pages > 1 ? <span className="mg-pageof"> · Page {page} of {pages}</span> : null}</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <a className="mg-alertlink" href="#alerts"><MgpIcon name="bell" size={16} />Get alerts</a>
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
          <ul className="mg-rows">
            {list.map((i, n) => (
              <Fragment key={i.id}>
                {homeFirst && n === 0 && homeCount > 0 && <li className="mg-rowhead">In {homeState}</li>}
                {homeFirst && n === homeCount && <li className="mg-rowhead">Other states and online</li>}
                {byMonth && (n === 0 || monthKey(list[n - 1]) !== monthKey(i)) && (
                  <li className="mg-rowhead mg-monthhead">
                    {/* Tap a month to collapse or open it (Neil 2026-12-19). */}
                    <button type="button" aria-expanded={!closed.has(monthKey(i))} onClick={() => toggleMonth(monthKey(i))}>
                      <MgpIcon name={closed.has(monthKey(i)) ? "chevron-right" : "chevron-down"} size={17} />
                      {monthLabel(monthKey(i))}
                      <span className="mg-monthcount">{list.filter((x) => monthKey(x) === monthKey(i)).length}</span>
                    </button>
                  </li>
                )}
                {!(byMonth && (closed.has(monthKey(i)) || (limit > 0 && rank[n] >= MONTH_SHOW + (monthMore[monthKey(i)] || 0)))) && <MgpListRow item={i} showPlayerTag={tab === "all"} eager={n < 4} />}
                {byMonth && limit > 0 && !closed.has(monthKey(i)) && (n === list.length - 1 || monthKey(list[n + 1]) !== monthKey(i)) && rank[n] + 1 > MONTH_SHOW + (monthMore[monthKey(i)] || 0) && (
                  <li className="mg-monthmore">
                    <button type="button" onClick={() => setMonthMore((m) => ({ ...m, [monthKey(i)]: (m[monthKey(i)] || 0) + 6 }))}>
                      Show {Math.min(6, rank[n] + 1 - MONTH_SHOW - (monthMore[monthKey(i)] || 0))} more in {monthLabel(monthKey(i)).replace(/ \d{4}$/, "")}
                      <MgpIcon name="chevron-down" size={16} />
                    </button>
                  </li>
                )}
              </Fragment>
            ))}
          </ul>
        )}
        {limit > 0 && pages > 1 && (
          <nav className="mg-pager" aria-label="Pages">
            <button type="button" className="mg-pagebtn" disabled={page === 1} onClick={() => goPage(page - 1)} aria-label="Previous page"><MgpIcon name="chevron-left" size={18} />Prev</button>
            {Array.from({ length: pages }, (_, k) => k + 1)
              .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
              .map((n, k, arr) => (
                <Fragment key={n}>
                  {k > 0 && n - arr[k - 1] > 1 && <span className="mg-pagegap">…</span>}
                  <button type="button" className="mg-pagebtn mg-pagenum" aria-current={n === page ? "page" : undefined} onClick={() => goPage(n)}>{n}</button>
                </Fragment>
              ))}
            <button type="button" className="mg-pagebtn" disabled={page === pages} onClick={() => goPage(page + 1)} aria-label="Next page">Next<MgpIcon name="chevron-right" size={18} /></button>
          </nav>
        )}
          </div>
          {featured.length > 0 && (
            <aside className="mg-featured" aria-labelledby="mg-featured-h">
              <h2 id="mg-featured-h"><MgpIcon name="star" size={18} />Featured</h2>
              <MgpCards items={featured} showPlayerTag={tab === "all"} eagerFirst={2} />
              {tab !== "trips" && <a className="mg-triplink" href="/browse?tab=trips"><MgpIcon name="plane" size={17} />See international trips<MgpIcon name="chevron-right" size={16} /></a>}
            </aside>
          )}
        </div>
      </div>
    </>
  );
}

