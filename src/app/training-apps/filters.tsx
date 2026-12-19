"use client";

import { TrainingApp } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef, type DirItem } from "@/components/snm/directory-view";

export function TrainingAppFilters({ apps, extra = [] }: { apps: TrainingApp[]; extra?: DirItem[] }) {
  const items = [...apps.map((r) => dirItem(r, {
    path: "training-apps", kind: "Training app", icon: "smartphone",
    facts: [r.category, r.providerName, r.price],
    values: { state: r.state, category: r.category },
    extraText: [r.providerName, r.category],
  })), ...extra]; // + products from club/team profiles
  const filters: FilterDef[] = [
    { key: "category", label: "Category", allLabel: "All categories", options: uniq([...apps.map((r) => r.category), ...extra.map((x) => x.values.category)]) },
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
