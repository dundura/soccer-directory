"use client";

import { useSession } from "next-auth/react";
import { Tryout, Club, Team } from "@/lib/types";
import { DirectoryView, dirItem, uniq, type FilterDef, type DirItem } from "@/components/snm/directory-view";
import { GridCard, SectionRow } from "@/components/snm/cards";

export function TryoutFilters({ tryouts, clubs = [], teams = [], extra = [] }: { tryouts: Tryout[]; clubs?: Club[]; teams?: Team[]; extra?: DirItem[] }) {
  const { data: session } = useSession();
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const bySlug = new Map(tryouts.map((t) => [t.slug, t]));

  const baseItems = tryouts.map((t) => dirItem(t, {
    path: "tryouts", kind: t.tryoutType || "Tryout", icon: "calendar-check",
    facts: [[t.dates, t.time].filter(Boolean).join(" · "), t.ageGroup, t.gender],
    values: { state: t.state, gender: t.gender, past: t.isPast ? "past" : "current" },
    extraText: [t.organizerName, t.clubName, t.tryoutType, t.ageGroup],
  }));
  // Club and team events of this type (listing_events), listed alongside the directory records.
  const items = [...baseItems, ...extra];
  const filters: FilterDef[] = [
    { key: "state", label: "State", allLabel: "All states", options: uniq([...tryouts.map((t) => t.state), ...extra.map((x) => x.values.state), ...clubs.map((c) => c.state), ...teams.map((t) => t.state)]) },
    { key: "gender", label: "Gender", allLabel: "Boys & girls", options: ["Boys", "Girls"] },
  ];

  async function togglePast(slug: string) {
    await fetch(`/api/tryouts/${slug}`, { method: "PATCH" });
    window.location.reload();
  }

  const recruiting = [...teams].sort((a, b) => Number(b.lookingForPlayers) - Number(a.lookingForPlayers)).slice(0, 3);
  const someClubs = clubs.slice(0, 3);

  return (
    <DirectoryView
      title="Soccer tryouts"
      intro="Find an evaluation near you, then confirm the next date with the coach or club."
      items={items}
      filters={filters}
      noun="tryout"
      nounPlural="tryouts"
      tabs={{ param: "tab", list: [
        { key: "current", label: "Current", match: (i: DirItem) => i.values.past !== "past" },
        { key: "past", label: "Past", match: (i: DirItem) => i.values.past === "past" },
      ] }}
      rowExtra={isAdmin ? (i) => {
        const t = bySlug.get(i.href.split("/").pop() || "");
        return t ? (
          <button type="button" onClick={() => togglePast(t.slug)} className="inline-flex items-center px-3 py-1.5 rounded-lg border border-[var(--sn-line)] text-xs font-semibold text-muted hover:bg-[var(--sn-ice)]">
            {t.isPast ? "Move to Current" : "Move to Past"}
          </button>
        ) : null;
      } : undefined}
      belowResults={
        <>
          {recruiting.length > 0 && (
            <section className="mt-14">
              <SectionRow title="Teams" href="/teams" linkLabel="See all teams" />
              <div className="sn-cards">
                {recruiting.map((t) => <GridCard key={t.id} l={{ href: `/teams/${t.slug}`, name: t.name, kind: t.lookingForPlayers ? "Team · Recruiting" : "Team", place: [t.city, t.state].filter(Boolean).join(", "), facts: [t.ageGroup, t.level, t.gender], image: t.teamPhoto || t.imageUrl, logo: t.logo, icon: "shirt" }} />)}
              </div>
            </section>
          )}
          {someClubs.length > 0 && (
            <section className="mt-14">
              <SectionRow title="Clubs" href="/clubs" linkLabel="See all clubs" />
              <div className="sn-cards">
                {someClubs.map((c) => <GridCard key={c.id} l={{ href: `/clubs/${c.slug}`, name: c.name, kind: "Club", place: [c.city, c.state].filter(Boolean).join(", "), facts: [c.level, c.gender], image: c.teamPhoto || c.imageUrl, logo: c.logo, icon: "shield" }} />)}
              </div>
            </section>
          )}
        </>
      }
    />
  );
}
