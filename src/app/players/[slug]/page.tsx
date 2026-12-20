import { getPlayerProfileBySlug, getPlayerProfileSlugs, getListingOwner } from "@/lib/db";
import { MgpPage, MgpHero, MgpBackLink, MgpButton, MgpVideo, MGP_ASSETS, metaLine } from "@/components/mgp/mgp-ui";
import { isEmbeddableVideo } from "@/lib/video-embed";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed, PhotoGallery } from "@/components/profile-ui";
import { PlayerAvatar } from "@/components/player-avatar";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ListingEventsSection } from "@/components/listing-events-section";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getPlayerProfileSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const player = await getPlayerProfileBySlug(slug);
  if (!player) return {};
  const { ogMeta } = await import("@/lib/og");
  return ogMeta(
    `${player.playerName} — ${player.position} | Player Profile`,
    player.description || `${player.position} from ${player.city}, ${player.state}. Birth year: ${player.birthYear}. ${player.lookingFor || ""}`,
    player.teamPhoto || player.imageUrl || player.logo,
    `/players/${slug}`,
  );
}

export default async function PlayerDetailPage({ params }: Props) {
  const { slug } = await params;

  let player;
  try {
    player = await getPlayerProfileBySlug(slug);
  } catch {
    throw new Error("Failed to load player profile. Please try again later.");
  }
  if (!player) notFound();

  let ownerId: string | null = null;
  try {
    ownerId = await getListingOwner("player", slug);
  } catch {
    ownerId = null;
  }

  const playerPhoto = player.teamPhoto || player.imageUrl;
  const positions = [player.position, player.secondaryPosition].filter(Boolean).join(" / ");
  const club = player.currentClub || player.teamName;
  const clubLevel = [player.level, player.league].filter((v, i, a) => v && a.indexOf(v) === i);
  const allVideos = [
    player.videoUrl,
    ...(Array.isArray(player.highlightVideos) ? player.highlightVideos : []).map((v) => v.url),
    player.videoUrl2,
    player.videoUrl3,
  ].filter((v): v is string => !!v && !!v.trim());
  // Feature the first link that can actually play here; others go under "More highlight videos".
  const featuredVideo = allVideos.find((v) => isEmbeddableVideo(v)) || allVideos[0];
  const moreVideos = allVideos.filter((v) => v !== featuredVideo);
  const videoTitles = new Map((Array.isArray(player.highlightVideos) ? player.highlightVideos : []).map((v) => [v.url, v.title]));

  return (
    <MgpPage hero={
      <MgpHero>
      <div className="flex items-start justify-between gap-3">
        <MgpBackLink tone="light" href="/guest-play?view=players#listings">All players</MgpBackLink>
        <ManageListingButton ownerId={ownerId} listingType="player" listingId={player.id} />
      </div>

      {/* ====== Header: photo, name, year/gender, location, contact ====== */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="flex items-center gap-5 sm:gap-8 min-w-0">
          {playerPhoto ? (
            <PlayerAvatar src={playerPhoto} name={player.playerName} imagePosition={player.imagePosition} className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover shrink-0" />
          ) : (
            <img src={`${MGP_ASSETS}/placeholders/default-player-avatar.png`} alt="" width={96} height={96} className="w-20 h-20 sm:w-24 sm:h-24 rounded-full shrink-0 bg-white" />
          )}
          <div className="min-w-0">
            <InlineEditField ownerId={ownerId} listingType="player" listingId={player.id} field="playerName" value={player.playerName} tag="h1" className="text-3xl sm:text-[38px] font-bold leading-tight text-white" />
            <p className="mt-1 text-lg sm:text-[21px] text-white/80">
              {metaLine([[player.birthMonth ? `${player.birthMonth} ${player.birthYear}` : player.birthYear, player.gender].filter(Boolean).join(" "), [player.city, player.state].filter(Boolean).join(", ")])}
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <MgpButton href={`/contact/player/${slug}`} disabled={!player.contactAvailable} disabledLabel="This player is not accepting messages right now">
            Contact parent/guardian
          </MgpButton>
          {!player.contactAvailable && <p className="mt-1.5 text-sm text-white/80 sm:text-right">Not accepting messages right now</p>}
        </div>
      </div>
      </MgpHero>
    }>

      {/* ====== Details left, highlight video right (stacked on mobile) ====== */}
      <div className={`grid grid-cols-1 gap-8 py-7 ${featuredVideo ? "md:grid-cols-[280px_1fr] md:gap-0" : ""}`}>
        <section className={featuredVideo ? "md:pr-7 md:border-r md:border-gray-200" : ""}>
          <h2 className="text-2xl sm:text-[27px] font-bold text-primary">Player details</h2>
          <dl className="mt-4 divide-y divide-gray-200">
            {positions && (
              <div className="pb-4">
                <dt className="text-[17px] text-muted">Position</dt>
                <dd className="mt-1 text-xl font-bold text-primary">{positions}</dd>
              </div>
            )}
            {(club || clubLevel.length > 0) && (
              <div className="py-4">
                <dt className="text-[17px] text-muted">Club / Level</dt>
                {club && <dd className="mt-1 text-xl font-bold text-primary">{club}</dd>}
                {clubLevel.length > 0 && <dd className="text-lg font-bold text-primary">{clubLevel.join(" · ")}</dd>}
              </div>
            )}
            {player.preferredFoot && (
              <div className="pt-4">
                <dt className="text-[17px] text-muted">Preferred foot</dt>
                <dd className="mt-1 text-xl font-bold text-primary">{player.preferredFoot}</dd>
              </div>
            )}
          </dl>
        </section>
        {featuredVideo && (
          <section className="md:pl-7 min-w-0">
            <h2 className="text-2xl sm:text-[27px] font-bold text-primary mb-4">Highlight video</h2>
            <MgpVideo url={featuredVideo} />
          </section>
        )}
      </div>

      <AmazonPicksStrip site="mgp" placement="inline" />

      {/* ====== More about the player (existing sections, shown only when filled in) ====== */}
      <div className="space-y-8 border-t border-gray-200 pt-7">
          {(player.description || player.lookingFor) && (
            <section>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-bold text-primary">About the player</h2>
                <EditSectionLink ownerId={ownerId} listingType="player" listingId={player.id} />
              </div>
              {player.description && (
                <InlineEditField ownerId={ownerId} listingType="player" listingId={player.id} field="description" value={player.description} tag="div" className="text-[17px] leading-relaxed text-primary whitespace-pre-line [&>p]:mb-2 [&>p:last-child]:mb-0" multiline />
              )}
              {player.lookingFor && <p className="text-[17px] leading-relaxed text-primary whitespace-pre-line mt-3">{player.lookingFor}</p>}
            </section>
          )}

          {moreVideos.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold text-primary mb-4">More highlight videos</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {moreVideos.map((url, i) => (
                  <div key={url + i}>
                    {videoTitles.get(url) && <p className="text-sm font-bold text-primary mb-1.5">{videoTitles.get(url)}</p>}
                    <MgpVideo url={url} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Game Highlights */}
          {player.gameHighlights && player.gameHighlights.length > 0 && (
            <section className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center justify-between p-5 sm:p-6 pb-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center">
                    <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                  </div>
                  <h2 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold text-primary uppercase tracking-tight">Game Highlights</h2>
                </div>
                <EditSectionLink ownerId={ownerId} listingType="player" listingId={player.id} />
              </div>
              <div className="p-5 sm:p-6 pt-4 space-y-5">
                {player.gameHighlights.map((gh, i) => (
                  <div key={i}>
                    <p className="text-sm font-bold text-primary mb-2">{gh.title}</p>
                    <div className="rounded-xl overflow-hidden border border-border">
                      <VideoEmbed url={gh.url} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Player Resume */}
          {player.cvUrl && (
            <section className="bg-white rounded-2xl shadow-sm p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center">
                  <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                </div>
                <h2 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold text-primary uppercase tracking-tight">Player Resume</h2>
              </div>
              <div className="flex items-center gap-4 p-4 bg-surface rounded-xl border border-border">
                <div className="flex-1">
                  <p className="text-sm font-bold text-primary">{player.playerName}</p>
                  <p className="text-xs text-muted">Player Resume / CV</p>
                </div>
                <a
                  href={player.cvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-accent text-white px-5 py-2.5 rounded-lg text-sm font-bold hover:bg-accent-hover transition-colors whitespace-nowrap"
                >
                  Open Resume
                </a>
              </div>
            </section>
          )}

          {/* Player Posts */}
          {/* Events */}
          <ListingEventsSection listingType="player" listingId={player.id} listingSlug={slug} ownerId={ownerId} />

          <ListingPostsSidebar listingType="player" listingId={player.id} slug={slug} ownerId={ownerId} />

          {/* Photos */}
          {player.photos && player.photos.length > 0 && (
            <section className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center justify-between p-5 sm:p-6 pb-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center">
                    <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  </div>
                  <h2 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold text-primary uppercase tracking-tight">Action Photos</h2>
                </div>
                <EditSectionLink ownerId={ownerId} listingType="player" listingId={player.id} />
              </div>
              <div className="p-5 sm:p-6 pt-4">
                <PhotoGallery photos={player.photos} />
              </div>
            </section>
          )}

          {/* Sponsors */}
          {player.sponsors && player.sponsors.length > 0 && (
            <SponsorsSection sponsors={player.sponsors} />
          )}

          {player.socialMedia && (player.socialMedia.instagram || player.socialMedia.youtube) && (
            <div className="flex items-center gap-4 text-[15px] font-bold">
              <span className="text-muted font-normal">Follow</span>
              {player.socialMedia.instagram && <a href={player.socialMedia.instagram.startsWith("http") ? player.socialMedia.instagram : `https://instagram.com/${player.socialMedia.instagram}`} target="_blank" rel="noopener" className="text-primary hover:text-accent">Instagram</a>}
              {player.socialMedia.youtube && <a href={player.socialMedia.youtube.startsWith("http") ? player.socialMedia.youtube : `https://youtube.com/${player.socialMedia.youtube}`} target="_blank" rel="noopener" className="text-primary hover:text-accent">YouTube</a>}
            </div>
          )}

          <InternalLinkBlock type="player" />
      </div>
    </MgpPage>
  );
}
