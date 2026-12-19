"use client";

import { Trainer } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef, type DirItem } from "@/components/snm/directory-view";

export function TrainerFilters({ trainers, extra = [] }: { trainers: Trainer[]; extra?: DirItem[] }) {
  const items = [...trainers.map((t) => dirItem(t, {
    path: "trainers", kind: "Trainer", icon: "users",
    facts: [t.specialty, t.priceRange, t.serviceArea],
    values: { state: t.state, specialty: t.specialty },
    extraText: [t.specialty, t.serviceArea],
  })), ...extra]; // + services from club/team profiles
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq([...trainers.map((t) => t.state), ...extra.map((x) => x.values.state)]) },
    // `specialty` matches the existing links (/trainers?specialty=Mental+Training).
    { key: "specialty", label: "Specialty", allLabel: "All specialties", options: uniq([...trainers.map((t) => t.specialty), ...extra.map((x) => x.values.specialty)]) },
  ];
  return (
    <DirectoryView
      title="Coaches & trainers"
      intro="Compare private and group trainers by specialty, area and rates."
      items={items}
      filters={filters}
      noun="trainer"
      nounPlural="trainers"
    />
  );
}
