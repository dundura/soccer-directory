"use client";

import { PhotoVideoService } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function PhotoVideoFilters({ services }: { services: PhotoVideoService[] }) {
  const items = services.map((r) => dirItem(r, {
    path: "photo-video-services", kind: "Photo & video", icon: "camera",
    facts: [r.category, r.providerName, r.price],
    values: { state: r.state, category: r.category },
    extraText: [r.providerName, r.category, r.description],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(services.map((r) => r.state)) },
    { key: "category", label: "Category", allLabel: "All categories", options: uniq(services.map((r) => r.category)) },
  ];
  return (
    <DirectoryView
      title="Photo & video services"
      intro="Find help with game footage, highlights and photography."
      items={items}
      filters={filters}
      noun="service"
      nounPlural="services"
    />
  );
}
