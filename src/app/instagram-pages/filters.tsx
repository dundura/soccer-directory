"use client";

import type { InstagramPage } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";
import { usefulFilters } from "@/components/snm/filter-toolbar";

// On the shared directory template since 2026-12-25 (search, filters in the address bar, count, Reset).
export function InstagramPageFilters({ pages }: { pages: InstagramPage[] }) {
  const items = pages.map((p) => dirItem(p, {
    path: "instagram-pages", kind: "Instagram page", icon: "camera",
    facts: [p.category, p.followerCount ? `${p.followerCount} followers` : "", p.ownerName],
    values: { category: p.category, state: p.state },
    extraText: [p.ownerName, p.category],
    searchDescription: true,
  }));
  const filters: FilterDef[] = usefulFilters([
    { key: "category", label: "Topic", allLabel: "All topics", options: uniq(pages.map((p) => p.category)) },
    { key: "state", label: "State", allLabel: "All states", options: uniq(pages.map((p) => p.state)) },
  ]);
  return (
    <DirectoryView
      title="Soccer Instagram pages"
      intro="Follow soccer creators on Instagram."
      items={items}
      filters={filters}
      noun="page"
      nounPlural="pages"
      searchPlaceholder="Search by name, owner or topic"
    />
  );
}
