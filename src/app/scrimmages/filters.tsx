"use client";

import { Scrimmage } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function ScrimmageFilters({ scrimmages }: { scrimmages: Scrimmage[] }) {
  const items = scrimmages.map((r) => dirItem(r, {
    path: "scrimmages", kind: "Scrimmage", icon: "flag",
    name: r.teamName,
    facts: [r.ageGroup, r.level, r.availability],
    values: { state: r.state, level: r.level, age: r.ageGroup, gender: r.gender, availability: r.availability },
    extraText: [r.teamName, r.level, r.ageGroup],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(scrimmages.map((r) => r.state)) },
    { key: "age", label: "Age group", allLabel: "All ages", options: uniq(scrimmages.map((r) => r.ageGroup)) },
    { key: "level", label: "Level", allLabel: "All levels", options: uniq(scrimmages.map((r) => r.level)) },
    { key: "gender", label: "Gender", allLabel: "Boys & girls", options: uniq(scrimmages.map((r) => r.gender)) },
    { key: "availability", label: "Availability", allLabel: "Any availability", options: uniq(scrimmages.map((r) => r.availability)) },
  ];
  return (
    <DirectoryView
      title="Find scrimmages"
      intro="Find an opponent for your team’s next friendly."
      items={items}
      filters={filters}
      noun="scrimmage"
      nounPlural="scrimmages"
    />
  );
}
