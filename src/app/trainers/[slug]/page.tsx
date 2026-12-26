import { Suspense } from "react";
import { getTrainerBySlug, getTrainerSlugs, getListingOwner } from "@/lib/db";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed, ShareButtons } from "@/components/profile-ui";
import { ReviewSection } from "@/components/review-section";
import { HeroImage } from "@/components/hero-image";
import { AnytimeInlineCTA } from "@/components/ui";
import { ProfileShell, SectionHead, externalUrl } from "@/components/snm/profile";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { FeaturedArticles } from "@/components/featured-articles";
import { PhotoGrid } from "@/components/photo-grid";
import { ClickableImage } from "@/components/clickable-image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ListingEventsSection, ListingEventsSidebar } from "@/components/listing-events-section";
import { ClampedText } from "@/components/clamped-text";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export const revalidate = 3600;

const DEFAULT_SIDEBAR_PHOTO = "https://media.anytime-soccer.com/wp-content/uploads/2026/01/idf.webp";
const DEFAULT_HERO_PHOTO = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/news_soccer08_16-9-ratio.webp";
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
    const slugs = await getTrainerSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const trainer = await getTrainerBySlug(slug);
  if (!trainer) return {};
  const { ogMeta, ownImage } = await import("@/lib/og");
const plainDescription = trainer.description
    ? trainer.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `${trainer.specialty} trainer in ${trainer.serviceArea}`;
    return ogMeta(
    `${trainer.name} | Private Soccer Trainer in ${trainer.city}, ${trainer.state}`,
    plainDescription,
    ownImage(trainer.imageUrl, trainer.teamPhoto, trainer.logo, trainer.previewImage),
    `/trainers/${slug}`,
  );
}

export default async function TrainerDetailPage({ params }: Props) {
  const { slug } = await params;

  let trainer;
  try {
    trainer = await getTrainerBySlug(slug);
  } catch {
    throw new Error("Failed to load trainer details. Please try again later.");
  }
  if (!trainer) notFound();

  let ownerId: string | null = null;
  try {
    ownerId = await getListingOwner("trainer", slug);
  } catch {
    ownerId = null;
  }

  const pageUrl = `https://myguestplayers.com/trainers/${slug}`;
  const heroPos = trainer.heroImagePosition ?? 50;
  const trainerPhotos = trainer.photos || [];
  const videoUrl = trainer.videoUrl || null;
  const availabilitySet = new Set(
    (trainer.practiceSchedule || []).map((d) => d.trim().slice(0, 3).toLowerCase())
  );
  const ytIdTrainer = videoUrl ? (videoUrl.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([^?&\s]+)/) || [])[1] : null;

  return (
    <>
      {ytIdTrainer && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "VideoObject",
            "name": `${trainer.name} | Soccer Trainer`,
            "description": `Watch training videos from ${trainer.name}, a private soccer trainer on MyGuestPlayers.`,
            "thumbnailUrl": `https://img.youtube.com/vi/${ytIdTrainer}/maxresdefault.jpg`,
            "embedUrl": `https://www.youtube.com/embed/${ytIdTrainer}`,
            "uploadDate": "2024-01-01",
          }) }}
        />
      )}
      <ProfileShell
        crumbs={[["Trainers", "/trainers"], [trainer.state, `/trainers?state=${encodeURIComponent(trainer.state)}`], [trainer.name]]}
        tools={<ManageListingButton ownerId={ownerId} listingType="trainer" listingId={trainer.id} />}
        save={{ href: `/trainers/${slug}`, name: trainer.name, kind: "Trainer", place: `${trainer.city}, ${trainer.state}`, image: trainer.logo || trainer.teamPhoto || trainer.imageUrl }}
        shareUrl={pageUrl}
        art={trainer.imageUrl || trainer.teamPhoto || trainer.previewImage}
        artPosition={heroPos}
        logo={trainer.logo}
        eyebrow={`Private soccer trainer · ${trainer.state}`}
        title={<InlineEditField ownerId={ownerId} listingType="trainer" listingId={trainer.id} field="name" value={trainer.name} tag="h1" />}
        tagline={trainer.tagline ? <InlineEditField ownerId={ownerId} listingType="trainer" listingId={trainer.id} field="tagline" value={trainer.tagline} tag="p" /> : undefined}
        where={[trainer.city, trainer.state].filter(Boolean).join(", ")}
        facts={[
          { label: "Specialty", value: trainer.specialty },
          { label: "Pricing", value: trainer.priceRange },
          { label: "Service area", value: trainer.serviceArea },
          { label: "Rating", value: trainer.rating > 0 ? `${trainer.rating} (${trainer.reviewCount})` : undefined },
          { label: "Available", value: trainer.practiceSchedule && trainer.practiceSchedule.length > 0 ? `${trainer.practiceSchedule.length} days / week` : undefined },
        ]}
        actions={
          <>
            <a className="sn-btn" href={`/contact/trainer/${slug}`}>Contact the trainer</a>
            {trainer.website && <a className="sn-btn sn-secondary" href={externalUrl(trainer.website)} target="_blank" rel="noopener noreferrer">Visit website ↗</a>}
          </>
        }
        side={
          <>
            <div className="sn-actionbox">
              <h2>Ask about a session</h2>
              <p>Ask about availability, session length, group size and pricing.</p>
              <a className="sn-btn" href={`/contact/trainer/${slug}`}>Contact {trainer.name}</a>
              {trainer.phone && <p className="mt-4 mb-0"><span className="text-muted">Phone</span><br /><strong className="text-primary">{trainer.phone}</strong></p>}
              {trainer.address && <p className="mt-3 mb-0"><span className="text-muted">Location</span><br /><strong className="text-primary">{trainer.address}</strong></p>}
              {trainer.socialMedia && (trainer.socialMedia.facebook || trainer.socialMedia.instagram) && (
                <div className="flex gap-4 mt-4 pt-4 border-t border-[var(--sn-line)] font-bold">
                  {trainer.socialMedia.instagram && <a href={trainer.socialMedia.instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}
                  {trainer.socialMedia.facebook && <a href={trainer.socialMedia.facebook} target="_blank" rel="noopener noreferrer">Facebook ↗</a>}
                </div>
              )}
            </div>
            <ListingEventsSidebar listingType="trainer" listingId={trainer.id} listingSlug={slug} ownerId={ownerId} />
            <ListingPostsSidebar listingType="trainer" listingId={String(trainer.id)} slug={slug} ownerId={ownerId} />
          </>
        }
      >
        <section>
          <SectionHead title={`About ${trainer.name}`} edit={<EditSectionLink ownerId={ownerId} listingType="trainer" listingId={trainer.id} />} />
          {trainer.description ? (
            <InlineEditField ownerId={ownerId} listingType="trainer" listingId={trainer.id} field="description" value={trainer.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" multiline />
          ) : (
            <p className="text-muted">Ask the trainer about their coaching background and session format.</p>
          )}
        </section>

        {(trainer.experience || trainer.credentials) && (
          <section>
            <SectionHead title="Background & credentials" />
            <div className="space-y-5">
              {trainer.experience && (
                <div>
                  <p className="sn-eyebrow mb-2">Experience</p>
                  <InlineEditField ownerId={ownerId} listingType="trainer" listingId={trainer.id} field="experience" value={trainer.experience} tag="p" className="text-sm text-primary leading-relaxed whitespace-pre-line" multiline />
                </div>
              )}
              {trainer.credentials && (
                <div>
                  <p className="sn-eyebrow mb-2">Credentials</p>
                      {trainer.credentials.length > 320 ? (
                        <ClampedText
                          text={trainer.credentials}
                          className="text-sm text-primary leading-relaxed"
                          clampLines={8}
                          label="Show all credentials"
                          title="Licenses &amp; Certifications"
                        />
                      ) : (
                        <InlineEditField ownerId={ownerId} listingType="trainer" listingId={trainer.id} field="credentials" value={trainer.credentials} tag="p" className="text-sm text-primary leading-relaxed whitespace-pre-line" multiline />
                      )}
                </div>
              )}
            </div>
          </section>
        )}

        <section>
          <SectionHead title="Availability" edit={<EditSectionLink ownerId={ownerId} listingType="trainer" listingId={trainer.id} />} />
          <div className="sn-days">
            {ALL_DAYS.map((day) => (
              <span key={day} className={availabilitySet.has(day.toLowerCase()) ? "sn-on" : ""}>{day}</span>
            ))}
          </div>
          <p className="sn-where mt-3">{trainer.address || trainer.serviceArea || `${trainer.city}, ${trainer.state}`}</p>
          {availabilitySet.size === 0 && <p className="text-muted text-sm mt-2">Available days aren’t listed yet. Ask the trainer for current openings.</p>}
        </section>

        <ListingEventsSection listingType="trainer" listingId={trainer.id} listingSlug={slug} ownerId={ownerId} />

        {(trainerPhotos.length > 0 || videoUrl) && (
          <section>
            <SectionHead title="Photos & video" edit={<EditSectionLink ownerId={ownerId} listingType="trainer" listingId={trainer.id} />} />
            {trainerPhotos.length > 0 && (
              <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2 ${videoUrl ? "mb-3" : ""}`}>
                <PhotoGrid photos={trainerPhotos} alt={`${trainer.name}${trainer.city ? ` ${trainer.city}` : ""} youth soccer, photo`} />
              </div>
            )}
            {videoUrl && <VideoEmbed url={videoUrl} />}
          </section>
        )}

        <Suspense fallback={<div className="h-24 bg-[var(--sn-ice)] rounded-2xl animate-pulse" />}>
          <AmazonPicksStrip site="snm" placement="inline" />
          <ReviewSection listingType="trainer" listingId={trainer.id} />
        </Suspense>

        {trainer.sponsors && trainer.sponsors.length > 0 && <SponsorsSection sponsors={trainer.sponsors} />}

        <FeaturedArticles />
        <InternalLinkBlock type="trainer" />
        <AnytimeInlineCTA />
      </ProfileShell>
    </>
  );
}
