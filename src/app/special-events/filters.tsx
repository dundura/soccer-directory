"use client";

import { useSession } from "next-auth/react";
import { SpecialEvent } from "@/lib/types";
import { listingEndedOn } from "@/lib/listing-past";
import { DirectoryView, dirItem, uniq, type FilterDef, type DirItem } from "@/components/snm/directory-view";

export function SpecialEventFilters({ events, extra = [], today }: { events: SpecialEvent[]; extra?: DirItem[]; today: string }) {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const bySlug = new Map(events.map((e) => [e.slug, e]));

  // Past once the last day has gone by, or when an admin moved it by hand.
  const endedByDate = (e: SpecialEvent) => !!listingEndedOn(e.dates, e.createdAt, today);

  const baseItems = events.map((e) => dirItem(e, {
    path: "special-events", kind: e.eventType || "Event", icon: "calendar",
    facts: [e.dates, e.ageGroup, e.gender],
    values: { state: e.state, gender: e.gender, type: e.eventType, past: e.isPast || endedByDate(e) ? "past" : "current" },
    extraText: [e.organizerName, e.clubName, e.eventType],
  }));
  // Club and team events of this type (listing_events), listed alongside the directory records.
  const items = [...baseItems, ...extra];
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq([...events.map((e) => e.state), ...extra.map((x) => x.values.state)]) },
    { key: "type", label: "Event type", allLabel: "All event types", options: uniq([...events.map((e) => e.eventType), ...extra.map((x) => x.values.type)]) },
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
      wall
      tabs={{ param: "tab", list: [
        { key: "current", label: "Current", match: (i: DirItem) => i.values.past !== "past" },
        { key: "past", label: "Past", match: (i: DirItem) => i.values.past === "past" },
      ] }}
      rowExtra={isAdmin ? (i) => {
        const e = bySlug.get(i.href.split("/").pop() || "");
        // Ended by its dates: nothing to move by hand (change the dates to bring it back).
        return e && (e.isPast || !endedByDate(e)) ? (
          <button type="button" onClick={() => togglePast(e.slug)} className="inline-flex items-center px-3 py-1.5 rounded-lg border border-[var(--sn-line)] text-xs font-semibold text-muted hover:bg-[var(--sn-ice)]">
            {e.isPast ? "Move to Current" : "Move to Past"}
          </button>
        ) : null;
      } : undefined}
    />
  );
}
