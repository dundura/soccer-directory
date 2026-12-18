// MyGuestPlayers home page: short intro + FAQ under the board, and the matching FAQPage
// structured data (one source so the visible text and the JSON-LD always agree) (Neil, 2026-12-17).
// Rules are hedged on purpose: they vary by tournament and association.
import { MGP_ORIGIN } from "@/lib/mgp-metadata";

export const MGP_HOME_INTRO =
  "MyGuestPlayers connects youth soccer teams that need extra players with players who want more games. Teams post guest player spots for tournaments, showcases and trips, and players and parents post when they are available. It's free for players, parents and coaches.";

export const MGP_HOME_FAQ: { q: string; a: string; link: { href: string; label: string } }[] = [
  {
    q: "What is a guest player?",
    a: "A guest player is a youth soccer player who joins another team for a single event, usually a tournament, showcase or trip, while staying registered with their own club. When the event ends, they go back to their home team.",
    link: { href: "/blog/what-is-a-guest-player-youth-soccer", label: "What is a guest player in youth soccer?" },
  },
  {
    q: "How many guest players can a team use?",
    a: "It varies by tournament and association. Many tournaments cap the number of guest players a team can carry, and some don't allow guests at all, so check the event's published guest player rules before you add anyone to your roster.",
    link: { href: "/blog/coaches-guide-to-guest-players", label: "A coach's guide to guest players" },
  },
  {
    q: "What paperwork do guest players need?",
    a: "Requirements vary by tournament, league and state association. Events commonly ask for a current player pass or card, a guest or loan form and a medical release, and some also want permission from the player's own club. The event's published rules always come first.",
    link: { href: "/blog/guest-player-paperwork-checklist", label: "The guest player paperwork checklist" },
  },
  {
    q: "How do I find a guest player spot?",
    a: "Pick the event first, then look for teams that need players for it. On MyGuestPlayers you can browse teams looking for guest players, post a listing so coaches can find your player, and sign up for alerts when new spots are posted. Let your own coach know before you reach out.",
    link: { href: "/blog/how-to-find-a-guest-player-spot", label: "How to find a guest player spot" },
  },
];

export function mgpHomeJsonLd(): object[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${MGP_ORIGIN}/#organization`,
      name: "MyGuestPlayers",
      url: `${MGP_ORIGIN}/`,
      logo: `${MGP_ORIGIN}/myguestplayers-assets/brand/homepage-ring-logo-header.png`,
      parentOrganization: { "@type": "Organization", name: "Anytime Soccer Training", url: "https://www.anytime-soccer.com" },
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${MGP_ORIGIN}/#website`,
      name: "MyGuestPlayers",
      url: `${MGP_ORIGIN}/`,
      publisher: { "@id": `${MGP_ORIGIN}/#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: MGP_HOME_FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ];
}
