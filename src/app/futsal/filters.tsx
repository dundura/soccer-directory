"use client";

import { FutsalTeam } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef } from "@/components/snm/directory-view";

export function FutsalFilters({ teams }: { teams: FutsalTeam[] }) {
  const items = teams.map((r) => dirItem(r, {
    path: "futsal", kind: r.lookingForPlayers ? "Futsal · Recruiting" : "Futsal", icon: "target",
    facts: [r.ageGroup, r.level, r.format],
    values: { state: r.state, level: r.level, age: r.ageGroup, gender: r.gender, recruiting: r.lookingForPlayers ? "yes" : "" },
    extraText: [r.clubName, r.level, r.format],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(teams.map((r) => r.state)) },
    { key: "level", label: "Level", allLabel: "All levels", options: uniq(teams.map((r) => r.level)) },
    { key: "age", label: "Age group", allLabel: "All ages", options: uniq(teams.map((r) => r.ageGroup)) },
    { key: "gender", label: "Gender", allLabel: "Boys & girls", options: uniq(teams.map((r) => r.gender)) },
    { key: "recruiting", label: "Recruiting", allLabel: "All teams", options: [{ value: "yes", label: "Recruiting players" }] },
  ];
  return (
    <DirectoryView
      title="Futsal teams"
      intro="Clubs, teams and programs that play futsal."
      items={items}
      filters={filters}
      noun="futsal team"
      nounPlural="futsal teams"
    />
  );
}
