// MyGuestPlayers /free: same design as anytime-soccer.com/free-resource-hub (Neil 2026-12-26: "should be the same as Anytime").
// The 15 resources MGP listed before (same links), plus the two Anytime hub tools MGP didn't have
// (training hours survey, development scorecard). Pictures are the Anytime hub's (www.anytime-soccer.com/hub/v2).

export type Group = 'players' | 'parents' | 'coaches';
export type Resource = {
  id: string;
  name: string;
  url: string;
  groups: Group[];
  type: 0 | 1 | 2;
  image: string | null; // Anytime hub picture name; null = navy text tile (big + small)
  art?: { big: string; small: string };
  cta: string;
  tags: string;
};

export const TYPES = ['Training plans & tools', 'Guides & ebooks', 'Soccer communities'] as const;

const AST = 'https://www.anytime-soccer.com';

export const RESOURCES: Resource[] = [
  { id: '7-day-soccer-training-plan', name: '7-Day Soccer Training Plan', url: `${AST}/free-soccer-drills-for-kids`, groups: ['players', 'parents', 'coaches'], type: 0, image: '7-day-soccer-training-plan', cta: 'Get it free', tags: 'ball control footwork dribbling individual routine practice schedule at home cone challenge email beginner 10 minute video a day juggling' },
  { id: '30-day-soccer-training-plan', name: '30-Day Soccer Training Plan', url: `${AST}/free-30-day-training-plan`, groups: ['players', 'parents'], type: 0, image: null, art: { big: '30-Day', small: 'Training plan.' }, cta: 'Get it free', tags: 'personalized schedule skill level step by step videos daily month routine at home individual' },
  { id: '100-free-soccer-drills', name: '100+ Soccer Drills by Age', url: `${AST}/free-soccer-training-videos-100-youtube-drills-by-age-group`, groups: ['coaches', 'players'], type: 0, image: '100-free-soccer-drills', cta: 'Get it free', tags: 'dribbling juggling passing YouTube videos library U6 U7 U8 U9 U10 U11 U12 U13 U14 U15 U16 U17 beginner advanced footwork games finishing ball control free drill collection team practice' },
  { id: 'compare-soccer-training-hours', name: 'Compare Training Hours', url: `${AST}/soccer-training-survey`, groups: ['parents', 'players'], type: 0, image: 'compare-soccer-training-hours', cta: 'Get it free', tags: 'weekly report comparison elite benchmark time PDF development hours academy survey routine' },
  { id: 'soccer-development-scorecard', name: 'Soccer Development Scorecard', url: `${AST}/soccer-development-scorecard`, groups: ['parents', 'coaches'], type: 0, image: 'soccer-development-scorecard', cta: 'Get it free', tags: 'track evaluate assessment checklist sidelines games player progress performance development game day' },
  { id: 'age-group-calculator', name: 'Age Group Calculator', url: `${AST}/calculator`, groups: ['parents', 'coaches'], type: 0, image: null, art: { big: 'Age group', small: 'Calculator.' }, cta: 'Get it free', tags: 'tool birth year season U6 U8 U10 U12 age group formation cycle calculate' },
  { id: 'most-important-soccer-skill', name: 'The Most Important Skill in Youth Soccer', url: `${AST}/the-most-important-skill-in-youth-soccer`, groups: ['parents', 'players', 'coaches'], type: 1, image: 'most-important-soccer-skill', cta: 'Get it free', tags: 'number one skill never taught basics player development guide ebook' },
  { id: 'soccer-training-at-home', name: 'Soccer Training at Home', url: `${AST}/must-have-guide-for-serious-soccer-parents`, groups: ['players', 'parents'], type: 1, image: 'soccer-training-at-home', cta: 'Get it free', tags: 'in-home garage living room indoor small space homework practice ebook individual guide routine' },
  { id: '20-soccer-club-questions', name: '20 Questions to Ask a Soccer Club', url: `${AST}/20-questions-every-parent-should-ask`, groups: ['parents'], type: 1, image: '20-soccer-club-questions', cta: 'Get it free', tags: 'ask every parent checklist team club tryouts selection coach fees cost ebook' },
  { id: 'rec-soccer-coaching-guide', name: 'Rec Soccer Coaching Guide', url: `${AST}/become-a-rec-coach-superhero`, groups: ['coaches', 'parents'], type: 1, image: 'rec-soccer-coaching-guide', cta: 'Get it free', tags: 'recreation recreational volunteer first time superhero team training beginner activities practice plans drills ebook coach' },
  { id: 'guest-player-guide', name: 'The Guest Player Guide', url: `${AST}/everything-you-need-to-know-about-guest-playing`, groups: ['players', 'parents', 'coaches'], type: 1, image: 'guest-player-guide', cta: 'Get it free', tags: 'guest playing tournament eligibility usys us club registration pass card Canada ebook' },
  { id: 'us-youth-soccer-monopoly', name: 'Monopoly in U.S. Youth Soccer', url: `${AST}/monopoly-addressing-issues-facing-youth-soccer-ebook`, groups: ['parents', 'coaches'], type: 1, image: 'us-youth-soccer-monopoly', cta: 'Get it free', tags: 'cost pay to play american reform system fees club access us soccer ebook' },
  { id: 'parent-trainers-playbook', name: 'The Parent Trainer’s Playbook', url: `${AST}/the-parent-trainers-playbook`, groups: ['parents'], type: 1, image: 'parent-trainers-playbook', cta: 'Get it free', tags: 'ebook at home competitive player parent trainer coaching own child dad development tips' },
  { id: 'soccer-player-card-guide', name: 'Soccer Player Cards Explained', url: `${AST}/everything-you-need-to-know-about-player-cards`, groups: ['parents', 'coaches', 'players'], type: 1, image: 'soccer-player-card-guide', cta: 'Get it free', tags: 'registration transfers eligibility leagues multiple teams player card pass tournaments ebook' },
  { id: 'soccer-parents-group', name: 'Anytime Soccer Training Parents', url: 'https://www.facebook.com/groups/anytimesoccerparents', groups: ['parents'], type: 2, image: 'soccer-parents-group', cta: 'Join the group', tags: 'support family facebook parents community group home questions' },
  { id: 'youth-soccer-coaches-group', name: 'Youth Soccer Coaches', url: 'https://www.facebook.com/groups/youthsoccercoach', groups: ['coaches'], type: 2, image: 'youth-soccer-coaches-group', cta: 'Join the group', tags: 'facebook coaches community group coaching training sessions ideas practice plans' },
  { id: 'guest-player-opportunities', name: 'Guest Player Opportunities', url: 'https://www.facebook.com/groups/guestplayers', groups: ['players', 'parents', 'coaches'], type: 2, image: 'guest-player-opportunities', cta: 'Join the group', tags: 'guest playing group opportunities games play facebook tournaments team posts roster openings competition spot' },
];

// Which show first for each audience. The 7-Day plan is always the first top pick.
export const PICKS: Record<Group | 'all', string[]> = {
  all: ['7-day-soccer-training-plan', 'guest-player-guide', 'soccer-training-at-home', 'rec-soccer-coaching-guide'],
  players: ['7-day-soccer-training-plan', 'most-important-soccer-skill', 'guest-player-guide', '30-day-soccer-training-plan'],
  parents: ['7-day-soccer-training-plan', 'soccer-training-at-home', '20-soccer-club-questions', 'parent-trainers-playbook'],
  coaches: ['7-day-soccer-training-plan', 'rec-soccer-coaching-guide', '100-free-soccer-drills', 'soccer-development-scorecard'],
};

export const TILES: { group: Group; word: string; line: string }[] = [
  { group: 'players', word: 'player', line: 'Get better on the ball.' },
  { group: 'parents', word: 'parent', line: 'Help your child train at home.' },
  { group: 'coaches', word: 'coach', line: 'Plan your next practice.' },
];

// Answers are HTML.
export const FAQS: { q: string; a: string }[] = [
  { q: 'What can my player do at home in 10 minutes?', a: `Start with day one of the <a href="${AST}/free-soccer-drills-for-kids">7-day training plan</a>. Clear a small space, grab a ball and follow the ball mastery video. Day two introduces juggling.` },
  { q: 'How do I find drills for my age group?', a: `Open the <a href="${AST}/free-soccer-training-videos-100-youtube-drills-by-age-group">soccer drill library</a> and pick U6, U8, U10, U12 or advanced. Choose one drill that fits the space and number of players you have.` },
  { q: 'How does guest playing work?', a: `Read <a href="${AST}/everything-you-need-to-know-about-guest-playing">the guest player guide</a> for the rules on player cards and eligibility, then join the <a href="https://www.facebook.com/groups/guestplayers">Guest Player Opportunities</a> group to find teams that need players.` },
  { q: 'How do I get the free resources?', a: 'Choose a resource above and enter your email on its signup page. Community links open Facebook, where you can request to join a group.' },
];

const strip = (h: string) => h.replace(/<[^>]+>/g, '');

export function hubJsonLd(url: string, description: string) {
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage', '@id': url + '#page', url, name: 'Free Soccer Resources', description, inLanguage: 'en-US',
        publisher: { '@type': 'Organization', name: 'MyGuestPlayers', url: 'https://myguestplayers.com/' },
        mainEntity: {
          '@type': 'ItemList', numberOfItems: RESOURCES.length,
          itemListElement: RESOURCES.map((r, i) => ({ '@type': 'ListItem', position: i + 1, name: r.name, url: r.url })),
        },
      },
      {
        '@type': 'FAQPage', '@id': url + '#faq',
        mainEntity: FAQS.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: strip(f.a) } })),
      },
    ],
  }).replace(/</g, '\\u003c');
}
