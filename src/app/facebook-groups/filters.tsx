"use client";

import type { FacebookGroup } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";
import { usefulFilters } from "@/components/snm/filter-toolbar";

// On the shared directory template since 2026-12-25: adds the search box this page was missing,
// filters in the address bar, a result count and Reset.
export function FacebookGroupFilters({ groups }: { groups: FacebookGroup[] }) {
  const items = groups.map((g) => dirItem(g, {
    path: "facebook-groups", kind: "Facebook group", icon: "users-round",
    facts: [g.category, g.privacy, g.memberCount ? `${g.memberCount} members` : ""],
    values: { category: g.category, state: g.state },
    extraText: [g.adminName, g.category],
    searchDescription: true,
  }));
  const filters: FilterDef[] = usefulFilters([
    { key: "category", label: "Topic", allLabel: "All topics", options: uniq(groups.map((g) => g.category)) },
    { key: "state", label: "State", allLabel: "All states", options: uniq(groups.map((g) => g.state)) },
  ]);
  return (
    <DirectoryView
      title="Soccer Facebook groups"
      intro="Join soccer communities on Facebook."
      items={items}
      filters={filters}
      noun="group"
      nounPlural="groups"
      searchPlaceholder="Search groups by name, city or topic"
    />
  );
}
