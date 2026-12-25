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


/** Cookie set after the club search email gate (full list unlocked). */
export const CLUB_GATE_COOKIE = "mgp_clubs_unlocked";
/** Results everyone sees before the email gate. */
export const CLUB_FREE_ROWS = 3;
