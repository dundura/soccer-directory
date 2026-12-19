"use client";

import { Recruiter } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function RecruiterFilters({ recruiters }: { recruiters: Recruiter[] }) {
  const items = recruiters.map((r) => dirItem(r, {
    path: "college-recruiting", kind: "Recruiting advisor", icon: "graduation-cap",
    facts: [r.specialty, r.priceRange],
    values: { state: r.state, specialty: r.specialty },
    extraText: [r.specialty, r.serviceArea],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(recruiters.map((r) => r.state)) },
    { key: "specialty", label: "Specialty", allLabel: "All specialties", options: uniq(recruiters.map((r) => r.specialty)) },
  ];
  return (
    <DirectoryView
      title="College recruiting"
      intro="Get help with college outreach and recruiting."
      items={items}
      filters={filters}
      noun="advisor"
      nounPlural="advisors"
    />
  );
}
