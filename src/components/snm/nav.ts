// Soccer Near Me redesign: the 4-item main menu (Find soccer, Rankings, Resources, Community).
// Every link points at an EXISTING route or an existing filter query link (ID camps, showcases,
// tournament regions and mental training stay as filters, same parameter names as before).

export type NavLink = { label: string; href: string; icon: string; external?: boolean };
export type NavSection = { title: string; links: NavLink[] };
export type NavMenu = { key: string; label: string; href?: string; sections?: NavSection[]; more?: { label: string; href: string } };

export const MAIN_NAV: NavMenu[] = [
  {
    key: "find",
    label: "Find soccer",
    sections: [
      {
        title: "Play",
        links: [
          // One club search, on MyGuestPlayers (Neil 2026-12-24, "no duplicates").
          { label: "Clubs", href: "https://myguestplayers.com/clubs", icon: "shield" },
          { label: "Teams", href: "/teams", icon: "shirt" },
          { label: "Tryouts", href: "/tryouts", icon: "calendar-check" },
          { label: "Guest play", href: "https://myguestplayers.com/", icon: "user-round-plus" },
          { label: "Futsal", href: "/futsal", icon: "target" },
          { label: "Scrimmages", href: "/scrimmages", icon: "flag" },
        ],
      },
      {
        title: "Camps & events",
        links: [
          { label: "Camps", href: "/camps", icon: "tent-tree" },
          { label: "Player ID camps", href: "/camps?type=Player+ID+Camp", icon: "award" },
          { label: "College showcases", href: "/camps?type=College+Showcase", icon: "graduation-cap" },
          { label: "Tournaments", href: "/tournaments", icon: "trophy" },
          { label: "Special events", href: "/special-events", icon: "calendar" },
          { label: "Soccer trips", href: "/international-trips", icon: "plane" },
        ],
      },
      {
        title: "Training & services",
        links: [
          { label: "Trainers", href: "/trainers", icon: "users" },
          { label: "Mental training", href: "/trainers?specialty=Mental+Training", icon: "brain" },
          { label: "Consultants", href: "/consultants", icon: "chart-column-big" },
          { label: "College recruiting", href: "/college-recruiting", icon: "graduation-cap" },
          { label: "Photo & video", href: "/photo-video-services", icon: "camera" },
          { label: "Other services", href: "/services", icon: "briefcase-business" },
        ],
      },
    ],
    more: { label: "Search all listings", href: "/search" },
  },
  { key: "rankings", label: "Rankings", href: "/rankings" },
  {
    key: "resources",
    label: "Resources",
    sections: [
      {
        title: "Read & listen",
        links: [
          { label: "Articles", href: "/blog", icon: "newspaper" },
          { label: "Podcasts", href: "/podcasts", icon: "mic" },
          { label: "Soccer blogs", href: "/blogs", icon: "book-open" },
          { label: "YouTube", href: "/youtube-channels", icon: "square-play" },
          { label: "Facebook groups", href: "/facebook-groups", icon: "users-round" },
          { label: "Instagram", href: "/instagram-pages", icon: "camera" },
          { label: "TikTok", href: "/tiktok-pages", icon: "music-2" },
        ],
      },
      {
        title: "Learn",
        links: [
          { label: "Free resources", href: "/free", icon: "gift" },
          { label: "Training apps", href: "/training-apps", icon: "smartphone" },
          { label: "Books & authors", href: "/books-and-authors", icon: "book-open" },
          { label: "Ebooks", href: "/ebooks", icon: "library" },
        ],
      },
      {
        title: "Shop",
        links: [
          { label: "Gear & equipment", href: "/gear", icon: "shopping-bag" },
          { label: "Recommendations", href: "/shop", icon: "store" },
          { label: "Giveaways", href: "/giveaways", icon: "gift" },
        ],
      },
    ],
  },
  {
    key: "community",
    label: "Community",
    sections: [
      {
        title: "Community",
        links: [
          { label: "Club reviews", href: "/club-reviews", icon: "star" },
          { label: "Forum", href: "/forum", icon: "message-circle" },
          { label: "Fundraisers", href: "/fundraiser", icon: "heart" },
        ],
      },
    ],
  },
];

/** Which top-level menu a pathname belongs to (for the red active underline). */
export function activeMenu(pathname: string): string {
  const first = "/" + (pathname.split("/")[1] || "");
  if (first === "/rankings") return "rankings";
  for (const menu of MAIN_NAV) {
    for (const s of menu.sections || []) {
      if (s.links.some((l) => l.href.split("?")[0] === first)) return menu.key;
    }
  }
  if (["/players", "/posts", "/event"].includes(first)) return first === "/players" ? "find" : "community";
  return "";
}
