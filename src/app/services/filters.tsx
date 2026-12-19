"use client";

import { Service } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function ServiceFilters({ services }: { services: Service[] }) {
  const items = services.map((r) => dirItem(r, {
    path: "services", kind: "Service", icon: "briefcase-business",
    facts: [r.category, r.providerName, r.price],
    values: { state: r.state, category: r.category },
    extraText: [r.providerName, r.category],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(services.map((r) => r.state)) },
    { key: "category", label: "Category", allLabel: "All categories", options: uniq(services.map((r) => r.category)) },
  ];
  return (
    <DirectoryView
      title="Soccer products & services"
      intro="Explore support for players, families and clubs."
      items={items}
      filters={filters}
      noun="service"
      nounPlural="services"
    />
  );
}
