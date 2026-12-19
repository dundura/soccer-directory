"use client";

import { TrainingApp } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function TrainingAppFilters({ apps }: { apps: TrainingApp[] }) {
  const items = apps.map((r) => dirItem(r, {
    path: "training-apps", kind: "Training app", icon: "smartphone",
    facts: [r.category, r.providerName, r.price],
    values: { state: r.state, category: r.category },
    extraText: [r.providerName, r.category],
  }));
  const filters: FilterDef[] = [
    { key: "category", label: "Category", allLabel: "All categories", options: uniq(apps.map((r) => r.category)) },
  ];
  return (
    <DirectoryView
      title="Soccer training apps"
      intro="Explore apps for skills, coaching and team management."
      items={items}
      filters={filters}
      noun="app"
      nounPlural="apps"
    />
  );
}
