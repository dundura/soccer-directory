"use client";

import { Camp } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef, type DirItem } from "@/components/snm/directory-view";

export function CampFilters({ camps, extra = [] }: { camps: Camp[]; extra?: DirItem[] }) {
  const baseItems = camps.map((c) => dirItem(c, {
    path: "camps", kind: c.campType || "Camp", icon: "tent-tree",
    facts: [c.dates, c.ageRange, c.gender],
    values: { state: c.state, type: c.campType, gender: c.gender },
    extraText: [c.organizerName, c.campType],
  }));
  // Club and team events of this type (listing_events), listed alongside the directory records.
  const items = [...baseItems, ...extra];
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq([...camps.map((c) => c.state), ...extra.map((x) => x.values.state)]) },
    // `type` matches the existing menu links (/camps?type=Player+ID+Camp, College+Showcase).
    { key: "type", label: "Camp type", allLabel: "All camp types", options: uniq([...camps.map((c) => c.campType), ...extra.map((x) => x.values.type)]) },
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
      wall
    />
  );
}
