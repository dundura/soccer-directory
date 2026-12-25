// League chips for the club search (safe on client and server; club-index.ts is server-only).
/** League filter chips, in display order. */
export const CLUB_LEAGUES = ["ECNL", "ECNL RL", "MLS NEXT", "GA", "NPL", "EDP", "USYS NL", "Rec", "International"] as const;
export type ClubLeague = (typeof CLUB_LEAGUES)[number];
export const LEAGUE_SLUG: Record<ClubLeague, string> = {
  ECNL: "ecnl", "ECNL RL": "ecnl-rl", "MLS NEXT": "mls-next", GA: "ga", NPL: "npl", EDP: "edp", "USYS NL": "usys-nl", Rec: "rec", International: "international",
};
export const LEAGUE_NAME: Record<ClubLeague, string> = {
  ECNL: "ECNL", "ECNL RL": "ECNL RL", "MLS NEXT": "MLS NEXT", GA: "Girls Academy", NPL: "NPL", EDP: "EDP", "USYS NL": "USYS National League", Rec: "Recreational", International: "International academies",
};


/** Cookie set by the older club search email gate (2026-12-24). It no longer unlocks anything. */
export const CLUB_GATE_COOKIE = "mgp_clubs_unlocked";
/** Club search sign-up wall (Neil 2026-12-25): set only after the visitor confirms their email (a signed value the
 *  server checks; src/lib/mgp-guide/club/wall.ts). Readable by the page so the in-browser searches unlock too. */
export const CLUB_CONFIRMED_COOKIE = "mgp_clubs_confirmed";
/** Results everyone sees before the email gate. */
export const CLUB_FREE_ROWS = 3;
