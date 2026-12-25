"use client";

import { Tournament } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef, type DirItem } from "@/components/snm/directory-view";

export function TournamentFilters({ tournaments, extra = [] }: { tournaments: Tournament[]; extra?: DirItem[] }) {
  const baseItems = tournaments.map((t) => dirItem(t, {
    path: "tournaments", kind: t.region === "International" ? "International tournament" : "Tournament", icon: "trophy",
    facts: [t.dates, t.ageGroups, t.level],
    values: { state: t.state, gender: t.gender, level: t.level, region: t.region || "US" },
    extraText: [t.organizer, t.level, t.format, t.country],
  }));
  // Club and team events of this type (listing_events), listed alongside the directory records.
  const items = [...baseItems, ...extra];
  const filters: FilterDef[] = [
    // `region` matches the existing links (/tournaments?region=US, ?region=International).
    { key: "region", label: "Region", allLabel: "US & international", options: [{ value: "US", label: "US tournaments" }, { value: "International", label: "International" }] },
    { key: "state", label: "State", allLabel: "All states", options: uniq([...tournaments.map((t) => t.state), ...extra.map((x) => x.values.state)]) },
    { key: "level", label: "Level", allLabel: "All levels", options: uniq(tournaments.map((t) => t.level)) },
    { key: "gender", label: "Gender", allLabel: "Boys & girls", options: uniq(tournaments.map((t) => t.gender)) },
  ];
  return (
    <DirectoryView
      title="Soccer tournaments"
      intro="Compare formats, age groups and entry fees. Confirm dates with the organizer."
      items={items}
      filters={filters}
      noun="tournament"
      nounPlural="tournaments"
      wall
    />
  );
}
