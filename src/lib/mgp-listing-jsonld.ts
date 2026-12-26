// Structured data for the myguestplayers.com listing pages (Neil, 2026-12-17):
// BreadcrumbList on every listing page, SportsEvent for team listings that have an event and a
// start date. Fields we don't have are left out. Player pages get breadcrumbs only (youth players:
// no Person data).
import { getGuestBySlug, getGuestPostBySlug, getPlayerProfileBySlug } from "@/lib/db";
import { MGP_ORIGIN, metaDescription, mgpOgImage } from "@/lib/mgp-metadata";
import { TEAM_SEEKING_PLAYERS } from "@/lib/types";
import { displayValue, listingHeadlineText } from "@/lib/listing-text";
import { listingImage } from "@/lib/safe-url";
import { hasEnded } from "@/lib/listing-dates";

type Crumb = { name: string; path: string };

export function breadcrumbJsonLd(crumbs: Crumb[]): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${MGP_ORIGIN}${c.path}` })),
  };
}

const HOME: Crumb = { name: "MyGuestPlayers", path: "/" };
const TEAMS: Crumb = { name: "Teams needing guest players", path: "/browse?tab=teams" };
const PLAYERS: Crumb = { name: "Players looking for a team", path: "/browse?tab=players" };

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Start day (YYYY-MM-DD) from free-text dates like "June 15-18, 2026" or "March 15, 2026". */
function startDayFromText(text: string | null | undefined): string {
  if (!text || !/\d{4}/.test(text)) return "";
  const t = text.replace(/(\d+)(st|nd|rd|th)\b/gi, "$1");
  const m = t.match(/\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*)\.?\s+(\d{1,2})\b[^\d]*?(?:\d{1,2}\s*,?\s*)?(\d{4})/i);
  if (!m) return "";
  const d = new Date(`${m[1].slice(0, 3)} ${m[2]}, ${m[3]} 12:00:00`);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function place(city?: string, state?: string, country?: string): object | undefined {
  const locality = (city || "").trim(), region = (state || "").trim();
  if (!locality && !region) return undefined;
  return {
    "@type": "Place",
    name: [locality, region].filter(Boolean).join(", "),
    address: {
      "@type": "PostalAddress",
      ...(locality ? { addressLocality: locality } : {}),
      ...(region ? { addressRegion: region } : {}),
      ...(country && country.trim() ? { addressCountry: country.trim() } : {}),
    },
  };
}

const MGP_ORG = { "@type": "Organization", name: "MyGuestPlayers", url: MGP_ORIGIN };

/** Search Console (2026-12-26) asked for offers.validFrom: requests open 30 days before the event (or today, if sooner). */
function offerValidFrom(startDate: string): string {
  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) return new Date().toISOString().slice(0, 10);
  const from = new Date(start.getTime() - 30 * 86400000);
  return from.toISOString().slice(0, 10);
}

function sportsEvent(o: { name: string; startDate: string; endDate?: string; url: string; description?: string; location?: object; team?: string; image?: string }): object {
  return {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: o.name,
    sport: "Soccer",
    startDate: o.startDate,
    ...(o.endDate && o.endDate >= o.startDate ? { endDate: o.endDate } : {}),
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url: o.url,
    ...(o.description ? { description: o.description } : {}),
    ...(o.location ? { location: o.location } : {}),
    // Search Console (2026-12-21) asked for image, organizer, performer and offers on every event:
    // the site's share image when the listing has none, the team (or MyGuestPlayers) as organizer
    // and performer, and a free offer, since applying to guest play through the site costs nothing.
    image: [o.image || mgpOgImage("mgp", "home").url],
    organizer: o.team ? { "@type": "SportsTeam", name: o.team } : MGP_ORG,
    performer: o.team ? { "@type": "SportsTeam", name: o.team } : MGP_ORG,
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD", availability: "https://schema.org/InStock", url: o.url, validFrom: offerValidFrom(o.startDate) },
    ...(o.team ? { competitor: { "@type": "SportsTeam", name: o.team } } : {}),
  };
}

/** /guest-play/[slug]: breadcrumbs + one SportsEvent per open event with a start date. */
export async function opportunityJsonLd(slug: string): Promise<object[]> {
  const opp = await getGuestBySlug(slug);
  if (!opp) return [];
  const { getListingEvents, openEvents } = await import("@/lib/guest-events");
  const all = await getListingEvents(opp);
  const open = openEvents(all, opp.filledAt);
  const path = `/guest-play/${slug}`;
  const title = open.length >= 2 || all.length >= 2 ? opp.teamName : listingHeadlineText((open[0] || all[0])?.name || opp.tournament, opp.teamName);
  const out: object[] = [breadcrumbJsonLd([HOME, TEAMS, { name: title, path }])];
  const image = listingImage(opp.teamPhoto) || listingImage(opp.logo) || undefined;
  const description = opp.description ? metaDescription(opp.description) : undefined;
  for (const ev of open) {
    if (!ISO_DAY.test(ev.startDate)) continue;
    out.push(sportsEvent({
      name: displayValue(ev.name) || `${opp.teamName}: guest players wanted`,
      startDate: ev.startDate,
      endDate: ISO_DAY.test(ev.endDate) ? ev.endDate : undefined,
      url: `${MGP_ORIGIN}${path}${open.length > 1 ? `#event-${ev.id}` : ""}`,
      description,
      location: place(ev.city || (ev.state ? "" : opp.city), ev.state || opp.state, opp.country),
      team: opp.teamName,
      image,
    }));
  }
  return out;
}

/** /guest-play/posts/[slug]: breadcrumbs; team posts with an event and readable dates also get a SportsEvent. */
export async function guestPostJsonLd(slug: string): Promise<object[]> {
  const post = await getGuestPostBySlug(slug);
  if (!post) return [];
  const isTeam = post.category === TEAM_SEEKING_PLAYERS;
  const path = `/guest-play/posts/${slug}`;
  const title = isTeam ? listingHeadlineText(post.eventName, post.title) : post.title;
  const out: object[] = [breadcrumbJsonLd([HOME, isTeam ? TEAMS : PLAYERS, { name: title, path }])];
  const event = displayValue(post.eventName);
  const start = startDayFromText(post.eventDates);
  const open = !post.filledAt && !hasEnded({ endsAt: post.endsAt, dates: post.eventDates });
  if (isTeam && event && start && open) {
    const location = (post.location || "").trim();
    out.push(sportsEvent({
      name: event,
      startDate: start,
      endDate: post.endsAt && ISO_DAY.test(String(post.endsAt).slice(0, 10)) ? String(post.endsAt).slice(0, 10) : undefined,
      url: `${MGP_ORIGIN}${path}`,
      description: post.body ? metaDescription(post.body) : undefined,
      location: location ? { "@type": "Place", name: location, address: location } : undefined,
      image: post.photos?.[0] || undefined,
    }));
  }
  return out;
}

export async function playerJsonLd(slug: string): Promise<object[]> {
  const player = await getPlayerProfileBySlug(slug);
  if (!player) return [];
  return [breadcrumbJsonLd([HOME, PLAYERS, { name: player.playerName, path: `/players/${slug}` }])];
}

export async function quickPostJsonLd(id: string): Promise<object[]> {
  const { getQuickPost } = await import("@/lib/mgp-quick-posts");
  const post = await getQuickPost(id);
  if (!post) return [];
  return [breadcrumbJsonLd([HOME, post.kind === "team" ? TEAMS : PLAYERS, { name: post.title, path: `/quick-posts/${id}` }])];
}
