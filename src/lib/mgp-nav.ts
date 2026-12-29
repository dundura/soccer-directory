// The MyGuestPlayers site menu (Soccer Near Me merged in, Neil 2026-12-25), shared by the header
// (src/components/mgp/mgp-header.tsx) and the menu hub pages (src/components/mgp/mgp-hub.tsx).
// "Top 3 and more" (Neil 2026-12-25): a group with a hub shows its first 3 links in the dropdown, then
// "More", which opens the hub page listing every link as a big card. The group label opens the hub too.
// Plain data (no "use client"), so server pages can read it.

export type NavLink = { href: string; label: string; icon: string; blurb: string };
export type NavHub = { href: string; title: string; seoTitle: string; intro: string; description: string };
/** hidden: kept for its hub page, but shown in the menu only as a link inside another group (Neil 2026-12-29). */
export type NavGroup = { key: string; label: string; hub?: NavHub; links: NavLink[]; hidden?: boolean };

/** How many links a hub group shows in the menu before "More". */
export const NAV_TOP = 3;

export const NAV_GROUPS: NavGroup[] = [
  { key: "guest", label: "Guest Play", links: [
    { href: "/browse?tab=teams", label: "Find opportunities", icon: "search", blurb: "Teams looking for guest players." },
    { href: "/browse?tab=players", label: "Find guest players", icon: "users", blurb: "Players looking for a team." },
    { href: "/tournaments-and-camps", label: "Tournaments & camps", icon: "trophy", blurb: "Tournaments, camps and trips." },
  ] },
  { key: "clubs", label: "Teams",
    hub: { href: "/clubs-and-teams", seoTitle: "Youth Soccer Clubs, Teams and Tryouts", title: "Teams.", intro: "Find a club, a team or a tryout.",
      description: "Find youth soccer clubs, teams and tryouts near you, read club reviews and list your own club or team." },
    links: [
      { href: "/clubs", label: "Clubs", icon: "search", blurb: "Find youth soccer clubs near you." },
      { href: "/teams", label: "Teams", icon: "users", blurb: "Browse youth soccer teams." },
      { href: "/tryouts", label: "Tryouts", icon: "clipboard-list", blurb: "Upcoming tryouts and open spots." },
      { href: "/top-soccer-clubs", label: "Top clubs by state", icon: "trophy", blurb: "Top-ranked clubs in every state and region." },
      { href: "/club-reviews", label: "Club reviews", icon: "star", blurb: "What parents say about clubs." },
      { href: "/futsal", label: "Futsal", icon: "zap", blurb: "Futsal clubs and programs." },
      { href: "/npl", label: "National 1 League (N1)", icon: "shield", blurb: "Clubs and leagues in the N1." },
      { href: "/get-listed", label: "List your club or team", icon: "plus", blurb: "Add your club or team for free." },
    ] },
  { key: "events", label: "Tournaments & Camps", hidden: true, /* in Guest Play (Neil 2026-12-29) */
    hub: { href: "/tournaments-and-camps", seoTitle: "Youth Soccer Tournaments and Camps", title: "Tournaments and camps.", intro: "Pick where you want to go.",
      description: "Find youth soccer tournaments, camps, special events and international trips near you and across the country." },
    links: [
      { href: "/tournaments", label: "Tournaments near you", icon: "map-pin", blurb: "Tournaments close to home." },
      { href: "/youth-tournaments", label: "Top youth tournaments", icon: "trophy", blurb: "The biggest tournaments in the country." },
      { href: "/camps", label: "Camps near you", icon: "calendar-days", blurb: "Soccer camps close to home." },
      { href: "/youth-soccer-camps", label: "Top youth soccer camps", icon: "star", blurb: "The best camps in the country." },
      { href: "/special-events", label: "Special events", icon: "flag", blurb: "Clinics, showcases and more." },
      { href: "/international-trips", label: "International trips", icon: "plane", blurb: "Play and train abroad." },
    ] },
  { key: "college", label: "College", hidden: true, /* in Resources (Neil 2026-12-29) */
    hub: { href: "/college", seoTitle: "College Soccer Recruiting", title: "College soccer.", intro: "Get ready to play in college.",
      description: "College soccer recruiting help: how recruiting works, an email to send college coaches, recruiting consultants, HBCU, Canadian and club college soccer." },
    links: [
      { href: "/college-recruiting", label: "College recruiting", icon: "book-open", blurb: "How college recruiting works." },
      { href: "/college-coach-email", label: "Email a college coach", icon: "mail", blurb: "A short email you can copy." },
      { href: "/consultants", label: "Recruiting consultants", icon: "handshake", blurb: "People who help with recruiting." },
      { href: "/hbcu-soccer", label: "HBCU soccer", icon: "shield", blurb: "HBCU soccer programs." },
      { href: "/canada-college-soccer", label: "College soccer in Canada", icon: "flag", blurb: "Programs at Canadian schools." },
      { href: "/college-club-soccer", label: "College club soccer", icon: "users", blurb: "Keep playing at any college." },
    ] },
  { key: "rankings", label: "Rankings", hidden: true, /* in Resources (Neil 2026-12-29) */
    hub: { href: "/rankings/all", seoTitle: "Youth Soccer Rankings and Club Lists", title: "Rankings.", intro: "Pick the rankings you want to see.",
      description: "Youth soccer rankings: national team rankings, event rankings, ECNL, Girls Academy and independent MLS NEXT club lists." },
    links: [
      { href: "/rankings", label: "Youth soccer rankings", icon: "trophy", blurb: "Top club teams by age." },
      { href: "/rankings/national", label: "National team rankings", icon: "flag", blurb: "Every age group, boys and girls." },
      { href: "/rankings/events", label: "Event rankings", icon: "calendar-days", blurb: "Rankings from top events." },
      { href: "/ecnl/girls", label: "ECNL girls clubs", icon: "shield", blurb: "Every ECNL girls club, ranked." },
      { href: "/ecnl/boys", label: "ECNL boys clubs", icon: "shield", blurb: "Every ECNL boys club, ranked." },
      { href: "/girls-academy", label: "Girls Academy clubs", icon: "star", blurb: "Every Girls Academy club, ranked." },
      { href: "/mls-next", label: "Independent MLS NEXT", icon: "trophy", blurb: "The best independent academies." },
    ] },
  { key: "resources", label: "Resources",
    hub: { href: "/resources", seoTitle: "Youth Soccer Resources", title: "Resources.", intro: "Trainers, books, apps and more.",
      description: "Youth soccer resources: private trainers, training apps, free resources, ebooks, gear picks, podcasts, videos and more." },
    links: [
      { href: "/college", label: "College", icon: "book-open", blurb: "College soccer recruiting help." },
      { href: "/rankings/all", label: "Rankings", icon: "trophy", blurb: "Youth soccer rankings and club lists." },
      { href: "/trainers", label: "Private trainers", icon: "user-round", blurb: "Find a trainer near you." },
      { href: "/free", label: "Free resources", icon: "book-open", blurb: "Free drills, plans and guides." },
      { href: "/ebooks", label: "Ebooks", icon: "book-open", blurb: "Soccer books to read." },
      { href: "/training-apps", label: "Training apps", icon: "zap", blurb: "Apps to train at home." },
      { href: "/blog", label: "Blog", icon: "book-open", blurb: "Guides for soccer parents." },
      { href: "/articles", label: "Articles", icon: "book-open", blurb: "Short reads on training." },
      { href: "/gear", label: "Gear picks", icon: "shirt", blurb: "Gear we recommend." },
      { href: "/podcasts", label: "Podcasts", icon: "circle-play", blurb: "Soccer podcasts to listen to." },
      { href: "/youtube-channels", label: "YouTube channels", icon: "circle-play", blurb: "Soccer channels to watch." },
      { href: "/instagram-pages", label: "Instagram pages", icon: "link-2", blurb: "Soccer accounts to follow." },
      { href: "/tiktok-pages", label: "TikTok pages", icon: "link-2", blurb: "Soccer creators on TikTok." },
      { href: "/facebook-groups", label: "Facebook groups", icon: "users", blurb: "Groups for soccer parents." },
      { href: "/blogs", label: "Soccer blogs", icon: "book-open", blurb: "Other soccer blogs to read." },
      { href: "/books-and-authors", label: "Books & authors", icon: "book-open", blurb: "Soccer books and their authors." },
      { href: "/photo-video-services", label: "Photo & video", icon: "circle-play", blurb: "Game photos and highlight videos." },
      { href: "/services", label: "Services", icon: "handshake", blurb: "Other services for soccer families." },
    ] },
];

/** The menu group whose hub page is at this path. */
export function navGroupForHub(href: string): NavGroup | undefined {
  return NAV_GROUPS.find((g) => g.hub?.href === href);
}

/** Hub page paths, for the sitemap and rewrites. */
export const NAV_HUB_PATHS = NAV_GROUPS.flatMap((g) => (g.hub ? [g.hub.href] : []));
