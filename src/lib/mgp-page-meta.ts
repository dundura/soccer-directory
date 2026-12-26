// generateMetadata builders for the MyGuestPlayers screens, shared by app/mgp/* and
// (for posts) the soccer-near-me.com routes. Listing pages use the listing's own
// user-written title and description. Player pages never use a player's photo as the
// share image (youth players): they use the neutral branded default.
import type { Metadata } from "next";
import { getGuestBySlug, getGuestPostBySlug, getPlayerProfileBySlug } from "@/lib/db";
import { TEAM_SEEKING_PLAYERS } from "@/lib/types";
import { metaDescription, mgpMetadata, type MgpHost } from "@/lib/mgp-metadata";
import { listingImage } from "@/lib/safe-url";
import { ogCardUrl } from "@/lib/og";
import { displayValue, joinParts, listingHeadlineText } from "@/lib/listing-text";

export function mgpHomeMeta(): Metadata {
  // Search title/description (Neil, 2026-12-17); the visible H1 stays "Find a team. Find a guest player."
  return mgpMetadata({
    host: "mgp", path: "/", title: "Youth Soccer Guest Player Opportunities | MyGuestPlayers", absoluteTitle: true,
    description: "Find guest player spots for youth soccer tournaments and showcases, or post your team's need. Free for players, parents and coaches.",
    image: "home",
  });
}

export function mgpBrowseMeta(): Metadata {
  return mgpMetadata({ host: "mgp", path: "/browse", title: "Browse guest play: teams and players", description: "Teams needing guest players and players looking for a team. Filter by state, age, gender and dates.", image: "home" });
}

export function mgpNewPostMeta(): Metadata {
  return mgpMetadata({ host: "mgp", path: "/guest-play/posts/new", title: "Post a listing", description: "Post a guest player or team listing on MyGuestPlayers.", image: "home", noindex: true });
}

export async function guestPostMeta(host: MgpHost, slug: string): Promise<Metadata> {
  const post = await getGuestPostBySlug(slug);
  if (!post) return {};
  const isTeam = post.category === TEAM_SEEKING_PLAYERS;
  const name = isTeam ? listingHeadlineText(post.eventName, post.title) : post.title;
  const meta = mgpMetadata({
    host,
    path: `/guest-play/posts/${slug}`,
    title: name,
    description: metaDescription(post.body),
    image: isTeam ? "teamPost" : "playerPost",
  });
  // The listing's own image is the link preview: the player's photo or the team's image (Neil 2026-12-17).
  // No photo: a card with the post's title on the guest-play art (never a stock youth photo).
  const photo = post.photos?.[0] || ogCardUrl("guest-play", name, isTeam ? "Team looking for guest players" : "Player looking for a team");
  return {
    ...meta,
    openGraph: { ...meta.openGraph, images: [{ url: photo, alt: post.title }] },
    twitter: { ...meta.twitter, images: [{ url: photo, alt: post.title }] },
  };
}

export async function mgpOpportunityMeta(slug: string): Promise<Metadata> {
  const opp = await getGuestBySlug(slug);
  if (!opp) return {};
  const { getListingEvents, openEvents } = await import("@/lib/guest-events");
  const multi = openEvents(await getListingEvents(opp), opp.filledAt).length >= 2;
  const meta = mgpMetadata({
    host: "mgp",
    path: `/guest-play/${slug}`,
    title: multi ? `${opp.teamName}: guest player events` : listingHeadlineText(opp.tournament, opp.teamName),
    description: metaDescription(opp.description, `${joinParts([opp.level, "guest player opportunity for", joinParts([opp.ageGroup, opp.gender], " ")], " ")}${displayValue(opp.tournament) ? ` at ${displayValue(opp.tournament)}` : ""} in ${joinParts([opp.city, opp.state], ", ")}.`),
    image: "teamPost",
  });
  // A team's own public listing image, when it has one, instead of the default.
  // No image of its own: a card with the listing's name on the guest-play art.
  const own = listingImage(opp.teamPhoto) || listingImage(opp.previewImage) || ogCardUrl("guest-play", multi ? opp.teamName : listingHeadlineText(opp.tournament, opp.teamName), "Team looking for guest players");
  if (own) {
    const img = { url: own, alt: opp.teamName };
    meta.openGraph = { ...meta.openGraph, images: [img] };
    meta.twitter = { ...meta.twitter, images: [img] };
  }
  return meta;
}

export async function mgpPlayerMeta(slug: string): Promise<Metadata> {
  const player = await getPlayerProfileBySlug(slug);
  if (!player) return {};
  const line = [player.birthYear, player.gender, player.position].filter(Boolean).join(" ");
  return mgpMetadata({
    host: "mgp",
    path: `/players/${slug}`,
    title: player.playerName,
    description: metaDescription(player.description, `${line} player profile on MyGuestPlayers.`),
    image: "playerPost",
  });
}


const QUICK_POSTS_DESC = "Quick Posts: short notes from teams looking for guest players and from players and parents looking for a team.";

export function quickPostsMeta(host: MgpHost): Metadata {
  return mgpMetadata({ host, path: "/quick-posts", title: "Quick Posts", description: QUICK_POSTS_DESC, image: "home" });
}

export async function quickPostMeta(host: MgpHost, id: string): Promise<Metadata> {
  const { getQuickPost } = await import("@/lib/mgp-quick-posts");
  const post = await getQuickPost(id);
  if (!post) return {};
  return mgpMetadata({
    host, path: `/quick-posts/${id}`, title: post.title, description: metaDescription(post.message),
    image: post.kind === "team" ? "teamPost" : "playerPost",
    // Short-lived want ads: keep them out of search results once filled or expired.
    noindex: !!post.filledAt || new Date(post.expiresAt) <= new Date(),
  });
}

export function quickPostFormMeta(host: MgpHost): Metadata {
  return mgpMetadata({ host, path: "/quick-posts/new", title: "Write a Quick Post", description: QUICK_POSTS_DESC, image: "home", noindex: true });
}
