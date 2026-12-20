import { Suspense } from "react";
import { getGearItemBySlug, getListingOwner } from "@/lib/db";
import { Badge } from "@/components/ui";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { PhotoGallery } from "@/components/profile-ui";
import { FeaturedArticles } from "@/components/featured-articles";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ReviewSection } from "@/components/review-section";
import { VideoEmbed } from "@/components/profile-ui";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingEventsSection } from "@/components/listing-events-section";
import { HeroImage } from "@/components/hero-image";
import { AnnouncementSection } from "@/components/announcement-section";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getGearItemBySlug(slug);
  if (!item) return {};
  const { ogMeta } = await import("@/lib/og");
  return ogMeta(
    `${item.name} — Gear | Soccer Near Me`,
    item.description?.slice(0, 160) || `Soccer gear — ${item.price} in ${item.city}, ${item.state}`,
    item.imageUrl,
    `/gear/${slug}`,
  );
}

const DEFAULT_IMAGE = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/news_soccer08_16-9-ratio.webp";

export default async function GearDetailPage({ params }: Props) {
  const { slug } = await params;
  const item = await getGearItemBySlug(slug);
  if (!item) notFound();
  const ownerId = await getListingOwner("marketplace", slug);

  const sidebarImage = item.imageUrl || DEFAULT_IMAGE;

  return (
    <>
      <div className="bg-primary text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <a href="/gear" className="text-white/50 text-sm hover:text-white transition-colors mb-4 inline-block">&larr; Back to Gear</a>
          <div className="flex flex-wrap gap-2 mb-4">
            <Badge variant="green">{item.category}</Badge>
            <Badge variant="default">{item.condition}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <InlineEditField ownerId={ownerId} listingType="gear" listingId={item.id} field="name" value={item.name} tag="h1" className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-primary uppercase leading-tight tracking-tight" />
              {item.tagline && (
                <InlineEditField ownerId={ownerId} listingType="gear" listingId={item.id} field="tagline" value={item.tagline} tag="p" className="text-white/80 text-sm font-medium" />
              )}
              <p className="text-white/60 text-lg">{item.city}, {item.state}</p>
            </div>
            <ManageListingButton ownerId={ownerId} listingType="gear" listingId={item.id} />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <div className="lg:w-[280px] shrink-0 space-y-6">
            <div className="bg-white rounded-2xl border border-border overflow-hidden">
              <img src={sidebarImage} alt={item.name} className="w-full object-contain" />
              <div className="p-6 space-y-4">
                <div>
                  <p className="text-xs text-muted font-medium uppercase tracking-wide">Price</p>
                  <p className="font-[family-name:var(--font-display)] font-bold text-2xl text-accent">{item.price}</p>
                </div>
                <div>
                  <p className="text-xs text-muted font-medium uppercase tracking-wide">Condition</p>
                  <p className="font-medium">{item.condition}</p>
                </div>
                <div>
                  <p className="text-xs text-muted font-medium uppercase tracking-wide">Category</p>
                  <p className="font-medium">{item.category}</p>
                </div>
                <div>
                  <p className="text-xs text-muted font-medium uppercase tracking-wide">Location</p>
                  <p className="font-medium">{item.city}, {item.state}{item.country && item.country !== "United States" ? `, ${item.country}` : ""}</p>
                </div>
                <hr className="border-border" />
                <a
                  href={`/contact/marketplace/${slug}`}
                  className="block w-full py-3 rounded-xl bg-accent text-white text-center font-semibold hover:bg-accent-hover transition-colors"
                >
                  Contact Seller
                </a>
              </div>
            </div>
            <ListingPostsSidebar listingType="gear" listingId={item.id} slug={slug} ownerId={ownerId} />
          </div>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            {/* Banner Image */}
            {item.previewImage && (
              <div className="rounded-2xl overflow-hidden mb-6">
                <HeroImage src={item.previewImage} alt={item.name} id={item.id} imagePosition={item.heroImagePosition} />
              </div>
            )}

            {/* Description */}
            <div className="bg-white rounded-2xl border border-border p-6 md:p-8 mb-6">
              <h2 className="font-[family-name:var(--font-display)] text-xl font-bold mb-4">Description</h2>
              <InlineEditField ownerId={ownerId} listingType="gear" listingId={item.id} field="description" value={item.description} tag="div" className="prose prose-sm max-w-none text-muted leading-relaxed whitespace-pre-wrap [&>p]:mb-2 [&>p:last-child]:mb-0" multiline />
            </div>

            {/* Special Offer */}
            {(item.announcementHeading || item.announcementText || item.announcementImage) && (
              <div className="bg-white rounded-2xl border border-border p-6 md:p-8 mb-6">
                <AnnouncementSection
                  heading={item.announcementHeading}
                  text={item.announcementText}
                  image={item.announcementImage}
                  ctaUrl={item.announcementCtaUrl}
                  ctaLabel={item.announcementCta || "Learn More →"}
                />
              </div>
            )}

            {/* About the Author */}
            {item.aboutAuthor && (
              <div className="bg-white rounded-2xl border border-border p-6 md:p-8 mb-6">
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold mb-4">About the Author</h2>
                <InlineEditField ownerId={ownerId} listingType="gear" listingId={item.id} field="aboutAuthor" value={item.aboutAuthor} tag="p" className="prose prose-sm max-w-none text-muted leading-relaxed whitespace-pre-wrap" multiline />
              </div>
            )}

            {/* Videos */}
            {(item.videoUrl || (item.extraVideos && item.extraVideos.length > 0)) && (
              <div className="bg-white rounded-2xl border border-border p-6 md:p-8 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Videos</h2>
                  <EditSectionLink ownerId={ownerId} listingType="gear" listingId={item.id} />
                </div>
                {item.videoUrl && <VideoEmbed url={item.videoUrl} />}
                {item.extraVideos && item.extraVideos.length > 0 && (
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    {item.extraVideos.slice(0, 5).map((ev, i) => (
                      <div key={i}>
                        {ev.title && <p className="text-sm font-semibold text-primary mb-1.5">{ev.title}</p>}
                        <VideoEmbed url={ev.url} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Photos */}
            {item.photos && item.photos.length > 0 && (
              <div className="bg-white rounded-2xl border border-border p-6 md:p-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold">Photos</h2>
                  <EditSectionLink ownerId={ownerId} listingType="gear" listingId={item.id} />
                </div>
                <PhotoGallery photos={item.photos} />
              </div>
            )}

            <Suspense fallback={<div className="bg-white rounded-2xl p-6 shadow-sm"><div className="h-5 w-24 bg-gray-200 rounded animate-pulse mb-4" /><div className="h-20 bg-gray-200 rounded animate-pulse" /></div>}>
              <AmazonPicksStrip site="snm" placement="inline" />
              <ReviewSection listingType="gear" listingId={item.id} />
            </Suspense>

            <ListingEventsSection listingType="gear" listingId={item.id} listingSlug={slug} ownerId={ownerId} />
            <ListingPostsSidebar listingType="gear" listingId={item.id} slug={slug} ownerId={ownerId} />
            <FeaturedArticles />

            {item.sponsors && item.sponsors.length > 0 && (
              <SponsorsSection sponsors={item.sponsors} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
