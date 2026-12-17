"use client";

// Latest posts feed on /browse with its own All / Players / Teams pills (Neil 2026-12-17).
import { useState } from "react";
import type { BoardItem } from "@/app/guest-play/board";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "player", label: "Players" },
  { id: "team", label: "Teams" },
] as const;
type Filter = (typeof FILTERS)[number]["id"];

export function LatestPosts({ items }: { items: BoardItem[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const shown = items
    .filter((i) => filter === "all" || (filter === "team" ? i.kind === "team" : i.kind !== "team"))
    .slice(0, 8);
  const viewAll = filter === "team" ? "teams" : filter === "player" ? "players" : "all";
  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-bold text-primary">Latest posts</h2>
        <a href={`/browse?tab=${viewAll}#listings`} className="text-[15px] font-bold text-accent hover:underline">View all ›</a>
      </div>
      <div aria-hidden="true" className="mt-2 h-1 w-[48px] rounded bg-accent" />
      <div role="group" aria-label="Show" className="mt-3 flex gap-2">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}
            className={`rounded-full px-3.5 py-1.5 text-[14px] font-bold ${filter === f.id ? "bg-primary text-white" : "border border-gray-300 text-primary hover:border-primary"}`}>
            {f.label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? <p className="mt-4 text-muted">No posts yet.</p> : (
        <ul className="mt-2">
          {shown.map((i) => (
            <li key={i.id} className="border-b border-gray-200">
              <a href={i.href} className="group block py-3">
                {/* Pill: navy for teams needing players, red for players looking for a team. */}
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white ${i.kind === "team" ? "bg-primary" : "bg-accent"}`}>{i.kind === "team" ? "Team" : "Player"}</span>
                <span className="mt-1 block text-[16px] font-bold leading-snug text-primary group-hover:text-accent">{i.title}</span>
                {i.meta && <span className="block text-[14px] text-muted">{i.meta}</span>}
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
