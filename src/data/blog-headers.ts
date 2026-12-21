// Blog header photos (Neil 2026-12-21, "Blog Headers - Soccer Near Me" pack): AI-edited widescreen
// 1600x900 versions of Neil's own youth soccer photos, served from /blog-headers/<file>.webp (plus a
// -960 copy). One entry per post slug: photo file (descriptive SEO name kept) and alt text written for
// that article. A post without an entry keeps its current lead image. Photos repeat only on unrelated posts.
export type HeaderPhoto = { file: string; alt: string };

export const SNM_HEADERS: Record<string, HeaderPhoto> = {
  "best-soccer-training-apps-for-kids-2027": { file: "soccer-dribbling-with-head-up-012", alt: "A youth player in white dribbles with her head up, the ball a few steps ahead, the kind of skill training apps help kids practice." },
  "1001-soccer-moves-to-practice-at-home": { file: "soccer-change-of-direction-026", alt: "A youth player leans into a turn with the ball at her feet, practicing a change-of-direction move." },
  "bulls-rush-fc-augusta-georgia-rush-soccer": { file: "soccer-teammates-celebrating-together-083", alt: "Club teammates in white and blue gather to celebrate during a youth soccer game." },
  "kc-legends-soccer-revolutionizing-player-development": { file: "soccer-midfield-ball-control-042", alt: "A youth midfielder in white guides the ball with a teammate nearby, a picture of club player development." },
  "guest-playing-guide": { file: "soccer-game-day-arrival-072", alt: "A youth player with a backpack and phone arrives at the field on game day, ready to guest play." },
  "youth-soccer-levels-of-competition-pyramid-explained": { file: "soccer-shoulder-to-shoulder-challenge-113", alt: "Players in navy and light blue compete shoulder to shoulder for the ball in a competitive youth game." },
  "best-soccer-camps-north-carolina-2026": { file: "soccer-team-warm-up-jog-071", alt: "Three youth soccer teammates jog together during a warm-up, like a morning at summer camp." },
  "pda-south-club-spotlight-ecnl-new-jersey": { file: "girls-soccer-team-huddle-047", alt: "Club teammates in black and white link arms in a huddle on the field." },
  "gate-city-soccer-club-homeschool-greensboro-nc": { file: "soccer-teammates-high-five-055", alt: "Two youth soccer teammates in green go for a high five at club training." },
  "15-minute-daily-soccer-routine-for-kids": { file: "soccer-close-control-dribbling-088", alt: "A youth player keeps the ball close on the grass, the close control a daily routine builds." },
  "questions-before-joining-club": { file: "soccer-player-sideline-hug-091", alt: "A smiling youth player in white hugs a parent at the field." },
  "college-showcase-guide": { file: "soccer-shooting-under-pressure-035", alt: "A player in white winds up to shoot beside a defender, the kind of moment college coaches watch at showcases." },
  "ecnl-vs-mls-next": { file: "soccer-tackle-in-stride-060", alt: "Elite youth players in red and turquoise stretch for the ball in low sunlight." },
  "home-soccer-training-equipment-worth-buying": { file: "one-on-one-soccer-sole-control-040", alt: "A youth player stops the ball under her foot as a defender approaches." },
  "mini-soccer-field-at-home-small-spaces": { file: "soccer-inside-foot-pass-014", alt: "A youth player in pink cleats follows through on an inside-foot pass." },
  "10-minute-ball-mastery-routine-for-kids": { file: "soccer-first-touch-airborne-ball-090", alt: "A youth player lifts her foot to control a ball in the air, a touch ball mastery work builds." },
  "top-10-questions-new-soccer-parents": { file: "soccer-team-group-hug-117", alt: "Youth soccer teammates in navy gather in a group hug." },
  "soccer-drills-for-10-year-olds": { file: "soccer-dribbling-past-an-opponent-089", alt: "A young player in black dribbles forward with a defender just behind." },
  "backyard-to-club-team-home-training-journey": { file: "girls-soccer-team-celebration-run-115", alt: "Three smiling club teammates in white run with arms outstretched." },
  "barefoot-soccer-training-changing-the-game": { file: "soccer-dribbling-and-scanning-041", alt: "A youth player in white glances sideways while controlling the ball." },
  "complete-guide-us-youth-soccer-structure-2026": { file: "soccer-player-reading-the-game-001", alt: "A youth player in black watches play develop to her left." },
  "hidden-problem-overcrowded-soccer-practices": { file: "soccer-ready-position-028", alt: "A youth player in navy bends her knees, waiting for the ball during practice." },
  "signs-child-losing-interest-in-soccer": { file: "soccer-player-game-focus-056", alt: "A youth player in a striped jersey and green headband looks across the field." },
  "n1-league-explained-for-parents": { file: "soccer-defender-closing-down-025", alt: "A defender in yellow closes in on an opponent in white during a league game." },
  "college-soccer-id-camps-guide-2026": { file: "soccer-header-in-front-of-goal-023", alt: "A player tracks a high ball near the goal, the kind of moment an ID camp puts in front of college coaches." },
  "college-soccer-showcase-guide-2026": { file: "soccer-sprint-off-the-ball-009", alt: "A player in black sprints across the field while looking left during a showcase-level game." },
  "coaching-u14-drills-force-communication": { file: "soccer-goalkeeper-organizing-defense-054", alt: "A goalkeeper in lime green points across the penalty area, talking to her defenders." },
  "balancing-fun-and-skill-development-youth-soccer": { file: "soccer-teammates-smiling-after-goal-086", alt: "Three smiling youth teammates run together near the goal." },
  "10-great-college-soccer-programs-hidden-gems": { file: "youth-soccer-captain-striking-the-ball-002", alt: "A player wearing a captain's armband winds up to strike the ball." },
  "child-not-getting-playing-time": { file: "soccer-pregame-headphones-068", alt: "A youth player with headphones and a backpack walks to the field before a game." },
  "why-club-soccer-is-so-expensive": { file: "soccer-team-handshake-celebration-085", alt: "Club teammates reach toward each other for a celebratory handshake." },
  "holiday-soccer-training-ideas-by-age": { file: "soccer-goal-celebration-082", alt: "A smiling youth player points as her teammates run after her." },
  "idf-futbol-club-cary-nc-featured": { file: "girls-soccer-team-red-jerseys-118", alt: "Club players in red jerseys smile and hug one another." },
  "us-soccer-maze-player-pathways-guide": { file: "soccer-player-scanning-before-a-pass-112", alt: "A player in white looks left while running toward the ball, reading her options." },
  "soccer-development-milestones-by-age": { file: "one-on-one-soccer-ball-control-005", alt: "A youth player in black controls the ball against a defender in blue." },
  "most-least-expensive-cities-youth-soccer-2026": { file: "soccer-sprint-to-loose-ball-022", alt: "Two youth players in yellow race after a loose ball." },
  "are-soccer-grip-socks-worth-it": { file: "soccer-shielding-the-ball-064", alt: "A player in orange cleats shields the ball, planted firmly against a defender behind her." },
  "guest-playing-ecnl-mls-next-rules": { file: "soccer-shoulder-check-011", alt: "A youth player looks over her shoulder as she runs in a competitive game." },
  "everton-academy-experience-pike-county-georgia": { file: "soccer-holding-off-a-defender-062", alt: "A player in white keeps her body between the defender and the ball at an academy session." },
  "how-it-works": { file: "youth-soccer-goalkeeper-gloves-104", alt: "A smiling youth goalkeeper in pink holds out her gloved hands." },
  "pcda-college-readiness-platform-spotlight": { file: "soccer-goalkeeper-kick-follow-through-034", alt: "A goalkeeper in pink extends her kicking leg in the follow-through." },
  "top-10-things-to-consider-choosing-soccer-college": { file: "soccer-goalkeeper-celebrating-at-goalpost-114", alt: "A goalkeeper in orange cheers beside the goalpost." },
  "top-7-soccer-training-apps-train-smarter-at-home": { file: "soccer-goalkeeper-goal-kick-105", alt: "A goalkeeper in turquoise steps toward the ball in front of the net." },
  "tryout-season-guide-carolinas": { file: "soccer-goalkeeper-claiming-a-high-ball-111", alt: "A goalkeeper in orange rises above the players with both hands extended." },
  "why-soccer-camps-are-the-best-part-of-summer": { file: "soccer-goalkeeper-two-handed-catch-110", alt: "A goalkeeper in green catches the ball with both gloves while airborne." },
  "why-home-training-matters": { file: "soccer-sprint-to-loose-ball-022", alt: "Two youth players in yellow race after a loose ball, the speed extra touches at home help build." },
  "best-soccer-balls-guide-2026": { file: "soccer-goalkeeper-overhead-catch-027", alt: "A goalkeeper in red jumps to catch the ball above her head." },
  "complete-u13-soccer-development-guide": { file: "soccer-midfield-ball-control-042", alt: "A young midfielder in white guides the ball with a teammate nearby." },
  "college-soccer-recruiting-process-2026": { file: "soccer-goalkeeper-leap-crossbar-050", alt: "A goalkeeper leaps with one glove extended toward a high ball." },
  "global-youth-soccer-cost-myth": { file: "soccer-teammates-high-five-055", alt: "Two youth soccer teammates in green go for a high five." },
  "hbcu-soccer-guide-all-programs-2026": { file: "youth-soccer-goalkeeper-catching-a-cross-106", alt: "A goalkeeper in mint catches a high ball above a crowd of players." },
  "in-home-soccer-training-parents-guide": { file: "soccer-holding-off-a-defender-062", alt: "A player in white keeps her body between a defender and the ball." },
  "soccer-coaching-licenses-usa-guide": { file: "soccer-goalkeeper-playing-from-the-back-108", alt: "A goalkeeper in yellow and black prepares to play the ball out from the back." },
  "mls-academy-rankings-mls-next-vs-ecnl-2026": { file: "soccer-goal-celebration-082", alt: "A smiling academy player points as her teammates run after her." },
  "7-rules-off-ball-movement-soccer": { file: "soccer-sprint-off-the-ball-009", alt: "A player in black sprints into space off the ball while looking left." },
  "complete-guide-player-cards-youth-soccer": { file: "soccer-pregame-headphones-068", alt: "A registered youth player with headphones and a backpack walks to the field before a game." },
  "best-soccer-rebounders-2025": { file: "youth-soccer-goalkeeper-gloves-104", alt: "A smiling youth goalkeeper in pink holds out her gloved hands." },
};

export const MGP_HEADERS: Record<string, HeaderPhoto> = {
  "what-is-a-guest-player-youth-soccer": { file: "girls-soccer-team-huddle-047", alt: "Teammates in black and white link arms in a huddle, the team a guest player joins for a weekend." },
  "how-to-find-a-guest-player-spot": { file: "soccer-team-warm-up-jog-071", alt: "Three teammates jog together in a pregame warm-up at a tournament." },
  "guest-player-paperwork-checklist": { file: "soccer-ready-position-028", alt: "A player in navy bends her knees and watches the game, ready once her paperwork is in order." },
  "coaches-guide-to-guest-players": { file: "soccer-team-handshake-celebration-085", alt: "Teammates reach toward each other for a handshake, welcoming a guest player." },
  "best-soccer-training-apps-2027": { file: "soccer-player-scanning-before-a-pass-112", alt: "A youth player in white looks up while running onto the ball, the awareness app drills help build between team sessions." },
  "player-cards-for-guest-players": { file: "soccer-teammates-smiling-after-goal-086", alt: "Three smiling teammates run together near the goal at a tournament." },
  "ecnl-mls-next-guest-player-rules": { file: "girls-soccer-team-red-jerseys-118", alt: "Players in red jerseys smile and hug one another after a game." },
  "free-soccer-moves-to-practice-before-guest-play": { file: "one-on-one-soccer-ball-control-005", alt: "A player in black controls the ball against a defender in blue." },
};

export const headerSrc = (h: HeaderPhoto) => `/blog-headers/${h.file}.webp`;
export const headerSrc960 = (h: HeaderPhoto) => `/blog-headers/${h.file}-960.webp`;

/** Stock covers shared across many posts (Boys1-10.jpg, the news_soccer08 placeholder used on 33
 *  posts, or none): for these the header photo also becomes the og:image. */
export function isGenericCover(url: string | null | undefined): boolean {
  return !url || /\/Boys\d+\.jpe?g(\?|$)/i.test(url) || /news_soccer08_16-9-ratio\.webp/i.test(url);
}

/** Banner props for BlogArticle, or null when the post has no mapped photo. */
export function headerBanner(map: Record<string, HeaderPhoto>, slug: string, origin: string) {
  const h = map[slug];
  return h ? { src: headerSrc(h), src960: headerSrc960(h), ldSrc: `${origin}${headerSrc(h)}`, alt: h.alt } : null;
}
