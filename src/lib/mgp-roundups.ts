// Guest player roundups: a dated index of listings added from the Facebook group, for Neil to
// share back in the group (Neil 2026-12-19). Add a new entry for each roundup; the page reads the
// listings live, so titles, dates and Filled/Ended status stay current.
export interface MgpRoundup {
  id: string; title: string; intro: string; slugs: string[];
  /** Optional heading per listing (e.g. the country for trips); otherwise listings group by state. */
  groupBy?: Record<string, string>;
  /** Hero label; defaults to "Guest player roundup". */
  eyebrow?: string;
  /** "cards" shows each listing as a picture card (its first photo, or a navy tile). */
  layout?: "rows" | "cards";
  /** Link-preview picture for Facebook shares. */
  ogImage?: string;
}

export const MGP_ROUNDUPS: MgpRoundup[] = [
  {
    id: "december-19-2026",
    title: "Guest player opportunities: December 19, 2026",
    intro: "Teams looking for guest players, from the Youth Soccer Guest Player Opportunities group. Tap any listing for the details and to contact the team.",
    slugs: [
      "2019-players-for-a-miami-tournament-january-ew04",
      "solar-south-17-18-g-adames-u9-girls-goalkeeper-for-vegas-cup-las-vegas-jfrz",
      "psi-soccer-academy-2013-2014-girls-for-swit-cup-2027-spain-r83w",
      "u17-girls-goalkeeper-for-pacnw-winter-classic-tukwila-b886",
      "u14-boys-goalkeeper-for-surf-challenge-cup-san-diego-q24d",
      "u13-u14-girls-goalkeeper-for-tournament-tallahassee-9a7h",
      "next-level-usa-u13-player-for-england-trip-february-9v7g",
      "u15-girls-goalkeeper-and-forward-for-concorde-fire-challenge-cup-atlanta-4d0v",
      "nebraska-team-u17-girls-for-usys-nationals-pxcc",
      "u10-girls-goalkeeper-for-dimitri-cup-lakewood-ranch-nat3",
      "2016-boys-goalkeeper-for-dmv-champion-cup-fredericksburg-1rkz",
      "u12-girls-for-copa-surf-tukwila-gzhe",
      "u14-girls-center-midfielder-for-dimitri-cup-lakewood-ranch-0cw9",
      "2013-boys-goalkeeper-for-copa-talento-futsal-springfield-q8uf",
      "2009-2011-girls-for-disney-college-showcase-4d1s",
      "u17-boys-for-tournament-florida-january-1-3-kyb3",
      "u8-boys-and-girls-indoor-subs-middle-tennessee-dbio",
      "u13-boys-indoor-subs-middle-tennessee-vyh7",
      "2008-2009-boys-p1-team-for-pdt-phoenix-j4t6",
      "orlando-city-lake-nona-u13-mls-next-goalkeeper-for-puma-kings-tournament-eu4o",
      "u14-surf-girls-for-tournament-of-champions-san-diego-skcm",
      "u15-u16-striker-or-winger-for-u16-girls-dimitri-cup-lakewood-ranch-ko18",
      "u8-u9-future-stars-goalkeeper-for-miami-tournament-fyk2",
    ],
  },
  {
    id: "international-trips",
    eyebrow: "International trips",
    layout: "cards",
    ogImage: "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/1797703681142-mic-football-2027.jpg",
    title: "International guest player trips",
    intro: "Vetted organizations offering international trip opportunities for guest players, all in one place: Spain, England and Sweden. Tap a trip for the details and to contact the club.",
    slugs: [
      "psi-soccer-academy-2013-2014-girls-for-swit-cup-2027-spain-r83w",
      "psi-soccer-academy-2008-2016-players-for-mic-football-2027-spain-pspq",
      "next-level-usa-u13-player-for-england-trip-february-9v7g",
      "nj14-international-2013-2014-girls-for-gothia-cup-2027-sweden-4ulo",
    ],
    groupBy: {
      "psi-soccer-academy-2013-2014-girls-for-swit-cup-2027-spain-r83w": "Spain",
      "psi-soccer-academy-2008-2016-players-for-mic-football-2027-spain-pspq": "Spain",
      "next-level-usa-u13-player-for-england-trip-february-9v7g": "England",
      "nj14-international-2013-2014-girls-for-gothia-cup-2027-sweden-4ulo": "Sweden",
    },
  },
];

export const getRoundup = (id: string) => MGP_ROUNDUPS.find((r) => r.id === id) || null;
