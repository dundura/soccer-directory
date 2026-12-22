// "Find a team" filter tabs (Neil 2026-12-22): one menu item, one page, the tab in the URL (?type=...).
// Links are query-only so they work on myguestplayers.com/find-a-team and on preview /mgp/find-a-team.
export const FIND_TEAM_TABS = [
  ["all", "All"],
  ["guest-play", "Guest play"],
  ["tryouts", "Tryouts"],
  ["tournaments", "Tournaments"],
  ["futsal", "Futsal"],
] as const;

export type FindTeamTab = (typeof FIND_TEAM_TABS)[number][0];

export function FindTeamTabs({ current }: { current: FindTeamTab }) {
  return (
    <div className="mg-wrap" style={{ paddingTop: 18 }}>
      <nav className="mg-seg" aria-label="Find a team">
        {FIND_TEAM_TABS.map(([key, label]) => (
          <a key={key} href={`?type=${key}`} {...(key === current ? { "aria-current": "page" as const } : {})}>{label}</a>
        ))}
      </nav>
    </div>
  );
}
