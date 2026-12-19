"use client";

import { YoutubeChannel } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function YoutubeChannelFilters({ channels }: { channels: YoutubeChannel[] }) {
  const items = channels.map((r) => dirItem(r, {
    path: "youtube-channels", kind: "YouTube channel", icon: "square-play",
    facts: [r.category, r.creatorName],
    values: { state: r.state, category: r.category },
    extraText: [r.creatorName, r.category],
  }));
  const filters: FilterDef[] = [
    { key: "category", label: "Category", allLabel: "All categories", options: uniq(channels.map((r) => r.category)) },
    { key: "state", label: "State", allLabel: "All states", options: uniq(channels.map((r) => r.state)) },
  ];
  return (
    <DirectoryView
      title="Soccer YouTube channels"
      intro="Channels for skills, coaching and the game."
      items={items}
      filters={filters}
      noun="channel"
      nounPlural="channels"
    />
  );
}
