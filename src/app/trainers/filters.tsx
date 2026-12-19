"use client";

import { Trainer } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function TrainerFilters({ trainers }: { trainers: Trainer[] }) {
  const items = trainers.map((t) => dirItem(t, {
    path: "trainers", kind: "Trainer", icon: "users",
    facts: [t.specialty, t.priceRange, t.serviceArea],
    values: { state: t.state, specialty: t.specialty },
    extraText: [t.specialty, t.serviceArea],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(trainers.map((t) => t.state)) },
    // `specialty` matches the existing links (/trainers?specialty=Mental+Training).
    { key: "specialty", label: "Specialty", allLabel: "All specialties", options: uniq(trainers.map((t) => t.specialty)) },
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
