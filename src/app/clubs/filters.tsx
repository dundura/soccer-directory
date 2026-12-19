"use client";

import { Club } from "@/lib/types";
import { DirectoryView, dirItem, uniq, CLUB_LEVELS, type FilterDef } from "@/components/snm/directory-view";

export function ClubFilters({ clubs }: { clubs: Club[] }) {
  const items = clubs.map((c) => dirItem(c, {
    path: "clubs", kind: "Club", icon: "shield",
    facts: [c.level, c.ageGroups, c.gender],
    values: { state: c.state, level: c.level, gender: c.gender },
    extraText: [c.level, c.league],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(clubs.map((c) => c.state)) },
    { key: "level", label: "Level", allLabel: "All levels", options: CLUB_LEVELS },
    { key: "gender", label: "Gender", allLabel: "Boys & girls", options: uniq(clubs.map((c) => c.gender)) },
  ];
  return (
    <DirectoryView
      title="Youth soccer clubs"
      intro="Compare age groups, levels and practice schedules, then contact the club."
      items={items}
      filters={filters}
      noun="club"
      nounPlural="clubs"
    />
  );
}
