"use client";

import { MarketplaceItem } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";
import { usefulFilters } from "@/components/snm/filter-toolbar";

// On the shared directory template since 2026-12-25 (search, filters in the address bar, count, Reset).
export function GearFilters({ items }: { items: MarketplaceItem[] }) {
  const list = items.map((i) => dirItem(i, {
    path: "gear", kind: "Gear", icon: "shirt",
    facts: [i.category, i.condition, i.price],
    values: { category: i.category, condition: i.condition, state: i.state },
    extraText: [i.category, i.condition],
    searchDescription: true,
  }));
  const filters: FilterDef[] = usefulFilters([
    { key: "category", label: "Category", allLabel: "All categories", options: uniq(items.map((i) => i.category)) },
    { key: "condition", label: "Condition", allLabel: "Any condition", options: uniq(items.map((i) => i.condition)) },
    { key: "state", label: "State", allLabel: "All states", options: uniq(items.map((i) => i.state)) },
  ]);
  return (
    <DirectoryView
      title="Soccer gear"
      intro="Browse soccer gear from the community."
      items={list}
      filters={filters}
      noun="item"
      nounPlural="items"
      searchPlaceholder="Search gear by name or type"
    />
  );
}
