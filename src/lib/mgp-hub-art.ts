// Photos for the menu hub pages (src/components/mgp/mgp-hub.tsx), restyled like the anytime-soccer.com
// Free Resource Hub (Neil 2026-12-25). Every image is already in /public. A link without a photo
// shows its icon on a navy tile instead.

const H = (name: string) => `/blog-headers/${name}-960.webp`;

/** Hero banner per hub (fades from navy on the left into the photo on the right). */
export const HUB_HERO: Record<string, string> = {
  "/tournaments-and-camps": "/blog-tournaments/tournament-generic.jpg",
  "/clubs-and-teams": "/blog-headers/girls-soccer-team-huddle-047.webp",
  "/college": "/blog-headers/soccer-player-reading-the-game-001.webp",
  "/rankings/all": "/blog-headers/soccer-goal-celebration-082.webp",
  "/resources": "/hero-soccer.webp",
};

/** Hub heroes as a share image where a 1200x630 version of the same art exists (else HUB_HERO is used). */
export const HUB_HERO_SOCIAL: Record<string, string> = {
  "/tournaments-and-camps": "/blog-tournaments/tournament-generic-social.jpg",
};

/** Card photo per link. */
export const LINK_ART: Record<string, string> = {
  // Tournaments & Camps
  "/tournaments": H("soccer-sprint-to-loose-ball-022"),
  "/youth-tournaments": H("soccer-teammates-celebrating-together-083"),
  "/camps": "/blog-camps/camp-generic.jpg",
  "/youth-soccer-camps": H("soccer-team-warm-up-jog-071"),
  "/special-events": H("soccer-team-handshake-celebration-085"),
  "/international-trips": H("soccer-team-group-hug-117"),
  // Teams
  "/clubs": H("girls-soccer-team-huddle-047"),
  "/tryouts": H("soccer-game-day-arrival-072"),
  "/teams": "/myguestplayers-assets/v2/teammates-1080.webp",
  "/top-soccer-clubs": H("soccer-goal-celebration-082"),
  "/club-reviews": H("soccer-player-sideline-hug-091"),
  "/futsal": H("soccer-close-control-dribbling-088"),
  "/npl": H("soccer-shoulder-to-shoulder-challenge-113"),
  "/get-listed": H("soccer-teammates-high-five-055"),
  // College
  "/college-recruiting": H("soccer-player-reading-the-game-001"),
  "/college-coach-email": H("soccer-player-scanning-before-a-pass-112"),
  "/consultants": H("soccer-player-game-focus-056"),
  "/hbcu-soccer": "/hbcu-art/hbcu-soccer-hero-bg-960.jpg",
  "/canada-college-soccer": "/blog-canada/college-soccer-in-canada-v2-960.jpg",
  "/college-club-soccer": H("soccer-teammates-smiling-after-goal-086"),
  // Rankings
  "/rankings": H("youth-soccer-captain-striking-the-ball-002"),
  "/rankings/national": H("soccer-team-group-hug-117"),
  "/rankings/events": H("soccer-goal-celebration-082"),
  "/ecnl/girls": H("girls-soccer-team-red-jerseys-118"),
  "/ecnl/boys": H("soccer-dribbling-past-an-opponent-089"),
  "/girls-academy": H("girls-soccer-team-celebration-run-115"),
  "/mls-next": H("soccer-shooting-under-pressure-035"),
  // Resources
  "/trainers": H("one-on-one-soccer-ball-control-005"),
  "/free": H("soccer-inside-foot-pass-014"),
  "/ebooks": H("soccer-pregame-headphones-068"),
  "/training-apps": H("soccer-dribbling-with-head-up-012"),
  "/blog": H("soccer-player-reading-the-game-001"),
  "/articles": H("soccer-midfield-ball-control-042"),
  "/gear": "/defaults/banner.webp",
  "/podcasts": H("soccer-player-game-focus-056"),
  "/youtube-channels": H("soccer-first-touch-airborne-ball-090"),
  "/instagram-pages": H("soccer-teammates-celebrating-together-083"),
  "/tiktok-pages": H("soccer-change-of-direction-026"),
  "/facebook-groups": H("soccer-player-sideline-hug-091"),
  "/blogs": H("soccer-dribbling-and-scanning-041"),
  "/books-and-authors": H("one-on-one-soccer-sole-control-040"),
  "/photo-video-services": H("soccer-goalkeeper-leap-crossbar-050"),
  "/services": H("soccer-team-handshake-celebration-085"),
};
