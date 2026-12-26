import { getFutsalTeamBySlug, getFutsalTeamSlugs, getListingOwner } from "@/lib/db";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed, ShareButtons } from "@/components/profile-ui";
import { AnytimeInlineCTA } from "@/components/ui";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { FeaturedArticles } from "@/components/featured-articles";
import { PhotoGrid } from "@/components/photo-grid";
import { ClickableImage } from "@/components/clickable-image";
import { ReviewSection } from "@/components/review-section";
import { HeroImage } from "@/components/hero-image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ListingEventsSection, ListingEventsSidebar } from "@/components/listing-events-section";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export const revalidate = 3600;

const DEFAULT_SIDEBAR_PHOTO = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/futsal.png";
const DEFAULT_HERO_PHOTO = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/futsal-scaled.jpg";
const DEFAULT_PHOTOS = [
  "https://media.anytime-soccer.com/wp-content/uploads/2026/02/ecln_boys.jpg",
  "https://media.anytime-soccer.com/wp-content/uploads/2026/02/ecnl_girls.jpg",
];
const DEFAULT_LOGO = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/ast_logo_shield_only_blue.png";
const DEFAULT_VIDEO = "https://youtu.be/JqombeGBALU";

const ALL_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getFutsalTeamSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const team = await getFutsalTeamBySlug(slug);
  if (!team) return {};
  const { ogMeta, ownImage } = await import("@/lib/og");
const plainDescription = team.description
    ? team.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `${team.level} futsal team for ${team.ageGroup} ${team.gender} in ${team.city}, ${team.state}`;
    return ogMeta(
    `${team.name} | Futsal Team in ${team.city}, ${team.state}`,
    plainDescription,
    ownImage(team.imageUrl, team.teamPhoto, team.logo),
    `/futsal/${slug}`,
    { card: { group: "futsal", name: team.name, sub: [team.city, team.state].filter(Boolean).join(", ") } },
  );
}

export default async function FutsalDetailPage({ params }: Props) {
  const { slug } = await params;
  const team = await getFutsalTeamBySlug(slug);
  if (!team) notFound();
  const ownerId = await getListingOwner("futsal", slug);

  const pageUrl = `https://myguestplayers.com/futsal/${slug}`;
  const heroPhoto = team.imageUrl || team.teamPhoto || DEFAULT_HERO_PHOTO;
  const teamPhotos = team.photos && team.photos.length > 0 ? team.photos : DEFAULT_PHOTOS;
  const logo = team.logo || DEFAULT_LOGO;
  const videoUrl = team.videoUrl === undefined || team.videoUrl === null ? DEFAULT_VIDEO : team.videoUrl || null;
  const practiceSet = new Set(
    (team.practiceSchedule || []).map((d) => d.trim().slice(0, 3).toLowerCase())
  );

  return (
    <>
      {/* Breadcrumb */}
      <div className="max-w-[1100px] mx-auto px-6 py-3.5 text-sm text-muted flex items-center justify-between">
        <div>
          <a href="/futsal" className="text-primary hover:underline">Futsal</a>
          {" \u203A "}
          <span>{team.state}</span>
          {" \u203A "}
          <span>{team.name}</span>
        </div>
        <ManageListingButton ownerId={ownerId} listingType="futsal" listingId={team.id} />
      </div>

      <div className="max-w-[1100px] mx-auto px-6 pb-16">
        <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] gap-6 items-start">

          {/* ====== LEFT SIDEBAR ====== */}
          <aside className="flex flex-col gap-4 order-2 lg:order-1">

            {/* Photo + Team ID + Contact */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
              <ClickableImage src={team.previewImage || team.teamPhoto || DEFAULT_SIDEBAR_PHOTO} alt={team.name} className="w-full min-h-[150px] max-h-[280px] object-contain bg-surface block p-2" />
              <div className="text-center py-3.5 px-4">
                <h3 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold text-primary uppercase tracking-tight leading-snug">{team.name}</h3>
                <p className="text-sm text-muted mt-1">{team.city}, {team.state}</p>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5 border-t border-border gap-2.5">
                {team.lookingForPlayers && (
                  <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-1.5 rounded-full flex-1 text-center">
                    Roster spots available!
                  </span>
                )}
                <a
                  href={`/contact/futsal/${slug}`}
                  className="bg-[#DC373E] text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-[#C42F36] transition-colors whitespace-nowrap"
                >
                  Contact
                </a>
              </div>
            </div>

            {/* Info Table */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
              {[
                { label: "Coach", value: team.coach },
                { label: "Age Group", value: team.ageGroup },
                { label: "Gender", value: team.gender },
                { label: "Level", value: team.level },
                { label: "Format", value: team.format },
                { label: "Season", value: team.season },
                ...(team.practiceSchedule && team.practiceSchedule.length > 0 ? [{ label: "Practice Days", value: team.practiceSchedule.join(", ") }] : []),
                ...(team.address ? [{ label: "Address", value: team.address }] : []),
              ].map((row) => (
                <div key={row.label} className="flex justify-between items-center px-4 py-[11px] border-b border-border last:border-b-0 text-[13.5px]">
                  <span className="text-muted font-medium">{row.label}</span>
                  <span className="font-bold text-primary text-right">{row.value}</span>
                </div>
              ))}
              {team.socialMedia && (team.socialMedia.facebook || team.socialMedia.instagram) && (
                <div className="flex justify-center gap-4 py-3.5 border-t border-border">
                  {team.socialMedia.instagram && (
                    <a href={team.socialMedia.instagram} target="_blank" className="w-[34px] h-[34px] rounded-full bg-surface flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-colors" title="Instagram">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                    </a>
                  )}
                  {team.socialMedia.facebook && (
                    <a href={team.socialMedia.facebook} target="_blank" className="w-[34px] h-[34px] rounded-full bg-surface flex items-center justify-center text-primary hover:bg-primary hover:text-white transition-colors" title="Facebook">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Details */}
            {(team.phone || team.address) && (
              <div className="bg-white rounded-2xl p-[18px] shadow-sm space-y-3.5">
                {team.phone && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Phone</p>
                    <p className="text-sm font-bold text-primary">{team.phone}</p>
                  </div>
                )}
                {team.address && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Location</p>
                    <p className="text-sm font-bold text-primary">{team.address}</p>
                  </div>
                )}
              </div>
            )}

            {/* Share */}
            <div className="bg-white rounded-2xl p-4 shadow-sm">
              <h4 className="text-sm font-bold mb-2.5">Share this profile!</h4>
              <ShareButtons url={pageUrl} title={team.name} />
            </div>

            {/* Our Posts */}
            <ListingPostsSidebar listingType="futsal" listingId={String(team.id)} slug={slug} ownerId={ownerId} />

            {/* Special Events */}
            <ListingEventsSidebar listingType="futsal" listingId={String(team.id)} listingSlug={slug} ownerId={ownerId} />
          </aside>

          {/* ====== RIGHT MAIN COLUMN ====== */}
          <main className="flex flex-col gap-5 order-1 lg:order-2">

            {/* Hero */}
            <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
              <HeroImage src={heroPhoto} alt={team.name} id={team.id} />
              <div className="p-7 flex gap-6 items-start">
              <img
                src={logo}
                alt={`${team.name} logo`}
                className="w-[72px] h-[72px] rounded-xl border-2 border-border object-contain shrink-0 p-1.5 bg-surface -mt-16 relative z-10"
              />
              <div className="flex-1 min-w-0">
                <InlineEditField ownerId={ownerId} listingType="futsal" listingId={team.id} field="name" value={team.name} tag="h1" className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-primary uppercase leading-tight tracking-tight" />
                {team.tagline && (
                  <InlineEditField ownerId={ownerId} listingType="futsal" listingId={team.id} field="tagline" value={team.tagline} tag="p" className="text-sm text-accent font-medium mt-1" />
                )}
                <p className="text-sm text-muted mt-1.5 mb-3 font-medium">
                  {team.clubName ? `${team.clubName} \u00b7 ` : ""}{team.city}, {team.state}
                </p>
                {team.description && (
                  <div className="mb-0">
                    <InlineEditField ownerId={ownerId} listingType="futsal" listingId={team.id} field="description" value={team.description} tag="div" className="text-sm leading-relaxed text-gray-500 whitespace-pre-line [&>p]:mb-2 [&>p:last-child]:mb-0" multiline />
                  </div>
                )}
                <div className="flex gap-2.5 mt-[18px] flex-wrap">
                  {team.lookingForPlayers && (
                    <a
                      href={`/contact/futsal/${slug}`}
                      className="bg-red-50 text-[#DC373E] border-2 border-red-200 px-[22px] py-[11px] rounded-lg text-sm font-bold hover:bg-red-100 transition-colors"
                    >
                      &#128197; Tryout Info
                    </a>
                  )}
                </div>
              </div>
              </div>
            </div>

            {/* At a Glance */}
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold text-primary uppercase tracking-tight">At a Glance</h3>
                <EditSectionLink ownerId={ownerId} listingType="futsal" listingId={team.id} />
              </div>
              <div className="grid grid-cols-2 gap-2.5 mt-1">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg leading-none">&#127942;</span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Level</span>
                  <span className="text-sm font-bold text-primary ml-auto">{team.level}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-lg leading-none">&#9917;</span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Format</span>
                  <span className="text-sm font-bold text-primary ml-auto">{team.format}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-lg leading-none">&#127941;</span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Season</span>
                  <span className="text-sm font-bold text-primary ml-auto">{team.season || "—"}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-lg leading-none">&#128197;</span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Age Group</span>
                  <span className="text-sm font-bold text-primary ml-auto">{team.ageGroup} {team.gender}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="text-lg leading-none">&#128170;</span>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Practices</span>
                  <span className="text-sm font-bold text-primary ml-auto">
                    {team.practiceSchedule && team.practiceSchedule.length > 0
                      ? `${team.practiceSchedule.length}x / week`
                      : "—"}
                  </span>
                </div>
                {team.positionsNeeded && (
                  <div className="flex items-center gap-2.5">
                    <span className="text-lg leading-none">&#128101;</span>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">Positions</span>
                    <span className="text-sm font-bold text-primary ml-auto">{team.positionsNeeded}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Practice Schedule */}
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold text-primary uppercase tracking-tight">Practice Schedule</h3>
                <EditSectionLink ownerId={ownerId} listingType="futsal" listingId={team.id} />
              </div>
              <div className="flex gap-2 flex-wrap">
                {ALL_DAYS.map((day) => (
                  <span
                    key={day}
                    className={`px-3.5 py-[7px] rounded-full text-sm font-semibold ${
                      practiceSet.has(day.toLowerCase())
                        ? "bg-primary text-white"
                        : "bg-surface text-gray-400"
                    }`}
                  >
                    {day}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 text-sm text-gray-500">
                <span className="text-base">&#128205;</span>
                <span>{team.address || `${team.city}, ${team.state}`}</span>
              </div>
            </div>

            {/* Photos & Video */}
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3.5">
                <h3 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold text-primary uppercase tracking-tight">Photos &amp; Video</h3>
                <EditSectionLink ownerId={ownerId} listingType="futsal" listingId={team.id} />
              </div>
              <div className={`grid grid-cols-2 gap-2.5 ${videoUrl ? "mb-4" : ""}`}>
                <PhotoGrid photos={teamPhotos} alt="Futsal photo" />
              </div>
              {videoUrl && <VideoEmbed url={videoUrl} />}
            </div>

            {/* Events */}
            <ListingEventsSection listingType="futsal" listingId={team.id} listingSlug={slug} ownerId={ownerId} />

            <FeaturedArticles />

            {/* ====== Sponsors ====== */}
            {team.sponsors && team.sponsors.length > 0 && (
              <div className="order-8 lg:order-none lg:col-start-2">
                <SponsorsSection sponsors={team.sponsors} />
              </div>
            )}

            {/* Reviews */}
            <AmazonPicksStrip site="snm" placement="inline" />
            <ReviewSection listingType="futsal" listingId={team.id} />

            <InternalLinkBlock type="futsal" />
            <AnytimeInlineCTA />

          </main>
        </div>
      </div>
    </>
  );
}
