"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AGE_GROUPS, GENDERS, POSITIONS, matchesPosition } from "@/lib/guest-community";
import { TripPill, ShowcasePill } from "@/components/mgp/mgp-ui";
import { useIsMgpHost } from "@/components/mgp/mgp-host";

// Listings without their own picture get one of the soccer photos (Soccer-Listing-Photos, Neil 2026-12-20),
// always the same one for the same listing.
const DEFAULT_THUMBS = ["01-girls-futsal.webp", "02-boys-futsal-keeper.webp", "03-girls-futsal-duel.webp", "04-boys-futsal-shot.webp", "05-boys-dribble.webp", "06-girls-strike.webp", "07-boys-duel.webp", "08-girls-goalkeeper.webp", "09-girls-celebration.webp", "10-coach-and-players.webp", "11-team-huddle.webp", "12-boys-high-five.webp", "13-cleat-and-ball.webp", "14-juggling.webp", "15-cone-drill.webp", "16-goal-net.webp", "17-boys-goalkeeper.webp", "18-girls-duel.webp", "19-header.webp", "20-corner-kick.webp"];
function defaultThumb(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return "/myguestplayers-assets/listing-thumbs/" + DEFAULT_THUMBS[h % DEFAULT_THUMBS.length];
}


export interface BoardItem {
  /** A past tryout: still listed (people can contact them) but clearly old (Neil 2026-12-17). */
  past?: boolean;
  /** International trip (location "Abroad"): shows the International Trip pill (Neil 2026-12-17). */
  trip?: boolean;
  /** Showcase event: Showcase pill (Neil 2026-12-17). */
  showcase?: boolean;
  /** The image is a team or club logo (shown whole on white, not cropped like a photo). */
  logo?: boolean;
  /** A tryout (Tryouts page card tag). */
  tryout?: boolean;
  id: string;
  kind: "team" | "player";
  href: string;
  title: string;
  meta: string;
  ageGroup: string;
  /** Several age groups / birth years (one event can have more than one). */
  ageGroups?: string[];
  gender: string;
  /** Team/club listing this card belongs to: shows a small Follow button. */
  follow?: { listingId: string; name: string; href: string };
  location: string;
  region: string;
  position: string;
  sortKey: string;
  /** Featured by admin (listing Feature button / pinned post): shown first on the home page. */
  featured?: boolean;
  /** Card picture: team logo / player photo (MyGuestPlayers mark when none) and a short description. */
  image?: string;
  blurb?: string;
  /** For /browse: posted time (newest first in "All") and the event's dates (YYYY-MM-DD, may be empty). */
  createdAt?: string;
  startDate?: string;
  endDate?: string;
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-md border-2 border-gray-200 bg-white pl-4 pr-10 py-3 text-[17px] text-primary focus:outline-none focus:border-primary cursor-pointer"
      >
        <option value="">{label}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      <svg aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-primary" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={3}><path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </label>
  );
}

export function Column({ heading, items: all, emptyText, striped = false, pageSize = 0, seeAllHref }: { heading: string; items: BoardItem[]; emptyText: string; striped?: boolean; pageSize?: number; seeAllHref?: string }) {
  // Optional pages (Tryouts page; Neil 2026-12-17).
  const [page, setPage] = useState(0);
  const pages = pageSize ? Math.max(1, Math.ceil(all.length / pageSize)) : 1;
  const items = pageSize ? all.slice(page * pageSize, page * pageSize + pageSize) : all;
  const go = (n: number) => { setPage(n); document.querySelector(`[aria-label="${heading}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return (
    <section aria-label={heading}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-[28px] sm:text-[32px] font-bold text-primary">{heading}</h2>
        {seeAllHref && <a href={seeAllHref} className="shrink-0 text-[15px] font-bold text-accent hover:underline">See all →</a>}
      </div>
      <div aria-hidden="true" className="mt-3 h-1 w-[60px] rounded bg-accent" />
      {items.length === 0 ? (
        <div className="py-8 text-primary flex items-center gap-5">
          <img src="/myguestplayers-assets/placeholders/empty-listings.png" alt="" width={72} height={72} className="w-[72px] h-[72px] shrink-0 opacity-90" />
          <div>
          <p className="text-muted">{emptyText}</p>
          <a href="/guest-play/posts/new" className="mt-2 inline-block font-bold text-accent hover:underline">Post a listing</a>
          </div>
        </div>
      ) : (
        <ul className="mt-4">
          {items.map((item, idx) => (
            // striped: light blue / white rows so a long list doesn't blend together (Tryouts page).
            <li key={item.id} className={`border-b border-gray-200 flex items-center gap-2 ${striped ? (idx % 2 === 0 ? "bg-[#EAF1F8]" : "bg-white") : ""}`}>
              <a href={item.href} className={`group flex flex-1 min-w-0 items-center justify-between gap-4 py-4 pr-2 ${striped ? "pl-3" : "pl-0.5"}`}>
                <span className="flex min-w-0 items-start gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.image || defaultThumb(String(item.id))} alt="" width={64} height={64} loading="lazy" className={`w-16 h-16 shrink-0 rounded-xl border border-gray-200 bg-white ${item.image ? "object-contain p-1" : "object-cover"}`} />
                  <span className="min-w-0">
                    {item.trip && <TripPill />}{item.showcase && <ShowcasePill />}
                    {item.past && <span className="mb-1 inline-block rounded-full bg-gray-200 px-2.5 py-0.5 text-[12px] font-bold uppercase tracking-wide text-gray-600">Past tryout</span>}
                    <span className="block text-lg sm:text-[21px] font-bold leading-snug text-primary group-hover:text-accent">{item.title}</span>
                    {item.meta && <span className="mt-0.5 block text-[15px] sm:text-[16px] text-muted">{item.meta}</span>}
                    {item.blurb && <span className="mt-1.5 block text-[14px] sm:text-[15px] text-gray-600 line-clamp-2">{item.blurb}</span>}
                  </span>
                </span>
                <svg aria-hidden="true" className="w-5 h-5 shrink-0 text-accent" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={3}><path d="M7 4l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </a>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav aria-label={`${heading} pages`} className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <button type="button" disabled={page === 0} onClick={() => go(page - 1)} className="rounded-md border-2 border-gray-300 px-3 py-1.5 text-[15px] font-bold text-primary disabled:opacity-40">‹ Prev</button>
          {Array.from({ length: pages }, (_, n) => (
            <button key={n} type="button" aria-current={n === page ? "page" : undefined} onClick={() => go(n)}
              className={`min-w-[38px] rounded-md px-3 py-1.5 text-[15px] font-bold ${n === page ? "bg-primary text-white" : "border-2 border-gray-300 text-primary"}`}>{n + 1}</button>
          ))}
          <button type="button" disabled={page === pages - 1} onClick={() => go(page + 1)} className="rounded-md border-2 border-gray-300 px-3 py-1.5 text-[15px] font-bold text-primary disabled:opacity-40">Next ›</button>
        </nav>
      )}
    </section>
  );
}

export function CommunityBoard({ items, filters = true }: { items: BoardItem[]; filters?: boolean }) {
  const params = useSearchParams();
  return <BoardView items={items} filters={filters} view={params.get("view")} initialState={params.get("state") || ""} />;
}

/** The board without reading the URL: the server-rendered Suspense fallback, so the listings are in the
 *  page HTML for search engines; CommunityBoard takes over in the browser (Neil, 2026-12-17). */
export function BoardView({ items, filters = true, view = null, initialState = "" }: { items: BoardItem[]; filters?: boolean; view?: string | null; initialState?: string }) {
  const isMgp = useIsMgpHost();
  // view: "teams" | "players" | null (both)
  const [location, setLocation] = useState(initialState);
  const [ageGroup, setAgeGroup] = useState("");
  const [gender, setGender] = useState("");
  const [position, setPosition] = useState("");

  const locations = useMemo(() => [...new Set(items.map((i) => i.region).filter(Boolean))].sort(), [items]);
  const ages = useMemo(() => {
    const present = new Set(items.flatMap((i) => (i.ageGroups?.length ? i.ageGroups : [i.ageGroup])).filter(Boolean));
    const known = AGE_GROUPS.filter((a) => present.has(a));
    const other = [...present].filter((a) => !AGE_GROUPS.includes(a)).sort();
    return [...known, ...other];
  }, [items]);

  const filtered = items.filter((i) => {
    if (location && !`${i.region}, ${i.location}`.toLowerCase().includes(location.toLowerCase())) return false;
    if (ageGroup && !(i.ageGroups?.length ? i.ageGroups.includes(ageGroup) : i.ageGroup === ageGroup)) return false;
    if (gender && i.gender !== gender && i.gender !== "Coed") return false;
    if (position && !matchesPosition(i.position, position)) return false;
    return true;
  });
  const teams = filtered.filter((i) => i.kind === "team");
  const players = filtered.filter((i) => i.kind === "player");
  const filtering = !!(location || ageGroup || gender || position);
  const none = filtering ? "No listings match these filters." : "No listings yet.";

  const showTeams = view !== "players";
  const showPlayers = view !== "teams";

  return (
    <div id="listings" className="scroll-mt-4 mx-auto max-w-[1180px]">
      {/* The home page keeps it simple: no filter bar there; Browse has the full search (Neil 2026-12-17). */}
      {filters && <div className="border-y border-gray-200 py-6 sm:px-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <FilterSelect label="Location" value={location} onChange={setLocation} options={locations} />
        <FilterSelect label="Age group" value={ageGroup} onChange={setAgeGroup} options={ages.length ? ages : AGE_GROUPS} />
        <FilterSelect label="Gender" value={gender} onChange={setGender} options={GENDERS} />
        <FilterSelect label="Position" value={position} onChange={setPosition} options={POSITIONS.filter((p) => p !== "Any position")} />
      </div>}

      {view && (
        <p className="mt-4 text-[15px] text-muted">
          Showing {view === "teams" ? "teams looking for players" : "players seeking opportunities"} ·{" "}
          <a href={isMgp ? "/#listings" : "/guest-play#listings"} className="font-bold text-accent hover:underline">Show all listings</a>
        </p>
      )}

      <div className={`mt-6 grid gap-10 ${showTeams && showPlayers ? "lg:grid-cols-2 lg:gap-0" : ""}`}>
        {showTeams && (
          <div className={showPlayers ? "lg:pr-12 lg:border-r lg:border-gray-200" : ""}>
            <Column heading="Upcoming Opportunities" items={teams} emptyText={none} seeAllHref={isMgp ? "/browse?tab=teams" : undefined} />
          </div>
        )}
        {showPlayers && (
          <div className={showTeams ? "lg:pl-12" : ""}>
            <Column heading="Featured Players" items={players} emptyText={none} seeAllHref={isMgp ? "/browse?tab=players" : undefined} />
          </div>
        )}
      </div>
    </div>
  );
}
