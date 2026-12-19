"use client";

import { Camp } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function CampFilters({ camps }: { camps: Camp[] }) {
  const items = camps.map((c) => dirItem(c, {
    path: "camps", kind: c.campType || "Camp", icon: "tent-tree",
    facts: [c.dates, c.ageRange, c.gender],
    values: { state: c.state, type: c.campType, gender: c.gender },
    extraText: [c.organizerName, c.campType],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(camps.map((c) => c.state)) },
    // `type` matches the existing menu links (/camps?type=Player+ID+Camp, College+Showcase).
    { key: "type", label: "Camp type", allLabel: "All camp types", options: uniq(camps.map((c) => c.campType)) },
    { key: "gender", label: "Gender", allLabel: "Boys & girls", options: uniq(camps.map((c) => c.gender)) },
  ];
  return (
    <DirectoryView
      title="Soccer camps"
      intro="Explore day camps, ID camps, clinics and showcases. Confirm dates and prices with the organizer."
      items={items}
      filters={filters}
      noun="camp"
      nounPlural="camps"
    />
  );
}
