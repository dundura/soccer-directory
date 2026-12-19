"use client";

import { useSession } from "next-auth/react";
import { SpecialEvent } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef, type DirItem } from "@/components/snm/directory-view";

export function SpecialEventFilters({ events }: { events: SpecialEvent[] }) {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const bySlug = new Map(events.map((e) => [e.slug, e]));

  const items = events.map((e) => dirItem(e, {
    path: "special-events", kind: e.eventType || "Event", icon: "calendar",
    facts: [e.dates, e.ageGroup, e.gender],
    values: { state: e.state, gender: e.gender, type: e.eventType, past: e.isPast ? "past" : "current" },
    extraText: [e.organizerName, e.clubName, e.eventType],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(events.map((e) => e.state)) },
    { key: "type", label: "Event type", allLabel: "All event types", options: uniq(events.map((e) => e.eventType)) },
    { key: "gender", label: "Gender", allLabel: "Boys & girls", options: uniq(events.map((e) => e.gender)) },
  ];

  async function togglePast(slug: string) {
    await fetch(`/api/special-events/${slug}`, { method: "PATCH" });
    window.location.reload();
  }

  return (
    <DirectoryView
      title="Special events"
      intro="Explore clinics, workshops and special events. Confirm dates with the organizer."
      items={items}
      filters={filters}
      noun="event"
      nounPlural="events"
      tabs={{ param: "tab", list: [
        { key: "current", label: "Current", match: (i: DirItem) => i.values.past !== "past" },
        { key: "past", label: "Past", match: (i: DirItem) => i.values.past === "past" },
      ] }}
      rowExtra={isAdmin ? (i) => {
        const e = bySlug.get(i.href.split("/").pop() || "");
        return e ? (
          <button type="button" onClick={() => togglePast(e.slug)} className="inline-flex items-center px-3 py-1.5 rounded-lg border border-[var(--sn-line)] text-xs font-semibold text-muted hover:bg-[var(--sn-ice)]">
            {e.isPast ? "Move to Current" : "Move to Past"}
          </button>
        ) : null;
      } : undefined}
    />
  );
}
