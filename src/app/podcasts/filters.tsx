"use client";

import { Podcast } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function PodcastFilters({ podcasts }: { podcasts: Podcast[] }) {
  const items = podcasts.map((r) => dirItem(r, {
    path: "podcasts", kind: "Podcast", icon: "mic",
    facts: [r.category, r.hostName ? `Hosted by ${r.hostName}` : ""],
    values: { state: r.state, category: r.category },
    extraText: [r.hostName, r.category],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(podcasts.map((r) => r.state)) },
    { key: "category", label: "Category", allLabel: "All categories", options: uniq(podcasts.map((r) => r.category)) },
  ];
  return (
    <DirectoryView
      title="Soccer podcasts"
      intro="Hear from coaches, players and parents."
      items={items}
      filters={filters}
      noun="podcast"
      nounPlural="podcasts"
    />
  );
}
