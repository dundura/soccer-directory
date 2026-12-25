"use client";

import { Team } from "@/lib/types";
import { DirectoryView, dirItem, uniq, CLUB_LEVELS, type FilterDef } from "@/components/snm/directory-view";

export function TeamFilters({ teams }: { teams: Team[] }) {
  const items = teams.map((t) => dirItem(t, {
    path: "teams", kind: t.lookingForPlayers ? "Team · Recruiting" : "Team", icon: "shirt",
    facts: [t.ageGroup, t.level, t.gender],
    values: { state: t.state, level: t.level, age: t.ageGroup, gender: t.gender, recruiting: t.lookingForPlayers ? "yes" : "" },
    extraText: [t.clubName, t.level, t.ageGroup],
  }));
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq(teams.map((t) => t.state)) },
    { key: "age", label: "Age group", allLabel: "All ages", options: uniq(teams.map((t) => t.ageGroup)) },
    { key: "level", label: "Level", allLabel: "All levels", options: CLUB_LEVELS },
    { key: "gender", label: "Gender", allLabel: "Boys & girls", options: uniq(teams.map((t) => t.gender)) },
    { key: "recruiting", label: "Recruiting", allLabel: "All teams", options: [{ value: "yes", label: "Recruiting players" }] },
  ];
  return (
    <DirectoryView
      title="Youth soccer teams"
      intro="Find a team that fits your player’s age and experience."
      items={items}
      filters={filters}
      noun="team"
      nounPlural="teams"
      searchPlaceholder="Search by team, club, city or state"
      wall
    />
  );
}
