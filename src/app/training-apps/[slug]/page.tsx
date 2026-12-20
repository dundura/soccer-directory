import { Suspense } from "react";
import { getTrainingAppBySlug, getTrainingAppSlugs, getListingOwner } from "@/lib/db";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed, ShareButtons } from "@/components/profile-ui";
import { FeaturedArticles } from "@/components/featured-articles";
import { PhotoGrid } from "@/components/photo-grid";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ReviewSection } from "@/components/review-section";
import { AnytimeInlineCTA } from "@/components/ui";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { AnnouncementSection } from "@/components/announcement-section";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingEventsSection } from "@/components/listing-events-section";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export const revalidate = 3600;

function normalizeUrl(url?: string) { return url ? (url.startsWith("http") ? url : `https://${url}`) : undefined; }
const DEFAULT_IMAGE = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/news_soccer08_16-9-ratio.webp";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getTrainingAppSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const app = await getTrainingAppBySlug(slug);
  if (!app) return {};
  const { ogMeta } = await import("@/lib/og");
  return ogMeta(
    `${app.name} | Training Apps | Soccer Near Me`,
    app.description || `${app.category} by ${app.providerName}`,
    app.imageUrl,
    `/training-apps/${slug}`,
  );
}

export default async function TrainingAppDetailPage({ params }: Props) {
  const { slug } = await params;

  let app;
  try {
    app = await getTrainingAppBySlug(slug);
  } catch {
    throw new Error("Failed to load training app details. Please try again later.");
  }
  if (!app) notFound();

  let ownerId: string | null = null;
  try {
    ownerId = await getListingOwner("trainingapp", slug);
  } catch {
    ownerId = null;
  }

  const pageUrl = `https://www.soccer-near-me.com/training-apps/${slug}`;
  const image = app.imageUrl || DEFAULT_IMAGE;
  const ytIdApp = app.videoUrl ? (app.videoUrl.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([^?&\s]+)/) || [])[1] : null;
  let photos: string[] = [];
  if (app.photos && app.photos.length > 0) {
    photos = app.photos;
  }

  return (
    <>
      {ytIdApp && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "VideoObject",
            "name": `${app.name} | Soccer Training App`,
            "description": `Watch demo videos for ${app.name}, a soccer training app listed on Soccer Near Me.`,
            "thumbnailUrl": `https://img.youtube.com/vi/${ytIdApp}/maxresdefault.jpg`,
            "embedUrl": `https://www.youtube.com/embed/${ytIdApp}`,
            "uploadDate": "2024-01-01",
          }) }}
        />
      )}
      {/* Breadcrumb */}
      <div className="max-w-4xl mx-auto px-6 py-3.5 text-sm text-muted flex items-center justify-between">
        <div>
          <a href="/training-apps" className="text-primary hover:underline">Training Apps</a>
          {" \u203A "}
          <span>{app.category}</span>
          {" \u203A "}
          <span>{app.name}</span>
        </div>
        <ManageListingButton ownerId={ownerId} listingType="trainingapp" listingId={app.id} />
      </div>

      <div className="max-w-4xl mx-auto px-6 pb-16">
        <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
          {/* Product Image */}
          <div className="bg-surface flex items-center justify-center p-8">
            <img
              src={image}
              alt={app.name}
              className="max-h-[400px] w-auto object-contain rounded-xl"
            />
          </div>

          {/* Product Info */}
          <div className="p-6 md:p-8">
            <div className="mb-4">
              <span className="inline-block px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-semibold mb-2">
                {app.category}
              </span>
              <InlineEditField ownerId={ownerId} listingType="trainingapp" listingId={app.id} field="name" value={app.name} tag="h1" className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-primary uppercase leading-tight tracking-tight" />
              {app.tagline && (
                <InlineEditField ownerId={ownerId} listingType="trainingapp" listingId={app.id} field="tagline" value={app.tagline} tag="p" className="text-base text-accent font-semibold mt-1.5" />
              )}
              <p className="text-sm text-muted mt-1">
                by {app.providerName} &middot; {app.city}, {app.state}
              </p>
              {app.price && (
                <p className="text-lg font-bold text-primary mt-2">{app.price}</p>
              )}
            </div>

            {app.description && (
              <div className="mb-6">
                <InlineEditField ownerId={ownerId} listingType="trainingapp" listingId={app.id} field="description" value={app.description} tag="div" className="text-gray-600 leading-relaxed [&>p]:mb-3 [&>p:last-child]:mb-0 [&>p:empty]:hidden [&_a]:text-[#DC373E] [&_a]:underline [&_a]:font-semibold" multiline />
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex gap-3 flex-wrap items-center mb-6">
              {app.appStoreUrl && (
                <a href={app.appStoreUrl.startsWith("http") ? app.appStoreUrl : `https://${app.appStoreUrl}`} target="_blank" rel="noopener">
                  <img src="https://developer.apple.com/assets/elements/badges/download-on-the-app-store.svg" alt="Download on App Store" style={{ height: '40px' }} />
                </a>
              )}
              {app.googlePlayUrl && (
                <a href={app.googlePlayUrl.startsWith("http") ? app.googlePlayUrl : `https://${app.googlePlayUrl}`} target="_blank" rel="noopener">
                  <img src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png" alt="Get it on Google Play" style={{ height: '48px' }} />
                </a>
              )}
              {app.website && (
                <a
                  href={app.website.startsWith("http") ? app.website : `https://${app.website}`}
                  target="_blank"
                  rel="noopener"
                  className="bg-accent text-white px-6 py-3 rounded-xl text-sm font-bold hover:bg-accent-hover transition-colors"
                >
                  Visit Website &rarr;
                </a>
              )}
              {app.socialMedia?.facebook && (
                <a href={app.socialMedia.facebook} target="_blank" rel="noopener" className="bg-white text-primary border-2 border-border px-4 py-3 rounded-xl text-sm font-bold hover:bg-surface transition-colors">Facebook</a>
              )}
              {app.socialMedia?.instagram && (
                <a href={app.socialMedia.instagram} target="_blank" rel="noopener" className="bg-white text-primary border-2 border-border px-4 py-3 rounded-xl text-sm font-bold hover:bg-surface transition-colors">Instagram</a>
              )}
              {app.socialMedia?.linkedin && (
                <a href={app.socialMedia.linkedin} target="_blank" rel="noopener" className="bg-white text-primary border-2 border-border px-4 py-3 rounded-xl text-sm font-bold hover:bg-surface transition-colors">LinkedIn</a>
              )}
              {app.socialMedia?.twitter && (
                <a href={app.socialMedia.twitter} target="_blank" rel="noopener" className="bg-white text-primary border-2 border-border px-4 py-3 rounded-xl text-sm font-bold hover:bg-surface transition-colors">X / Twitter</a>
              )}
              <a
                href={`/contact/trainingapp/${slug}`}
                className="bg-white text-primary border-2 border-border px-6 py-3 rounded-xl text-sm font-bold hover:bg-surface transition-colors"
              >
                Contact Provider
              </a>
            </div>

            {/* Special Offers */}
            {(app.announcementHeading || app.announcementText || app.announcementImage || app.announcementHeading2 || app.announcementText2 || app.announcementImage2 || app.announcementHeading3 || app.announcementText3 || app.announcementImage3) && (
              <div className="space-y-4 mb-6">
                {(app.announcementHeading || app.announcementText || app.announcementImage) && (
                  <AnnouncementSection heading={app.announcementHeading || "Special Offer"} text={app.announcementText} image={app.announcementImage} ctaUrl={normalizeUrl(app.announcementCtaUrl || app.website)} ctaLabel={app.announcementCta || "Learn More →"} />
                )}
                {(app.announcementHeading2 || app.announcementText2 || app.announcementImage2) && (
                  <AnnouncementSection heading={app.announcementHeading2 || "Special Offer"} text={app.announcementText2} image={app.announcementImage2} ctaUrl={normalizeUrl(app.announcementCtaUrl2 || app.website)} ctaLabel={app.announcementCta2 || "Learn More →"} />
                )}
                {(app.announcementHeading3 || app.announcementText3 || app.announcementImage3) && (
                  <AnnouncementSection heading={app.announcementHeading3 || "Special Offer"} text={app.announcementText3} image={app.announcementImage3} ctaUrl={normalizeUrl(app.announcementCtaUrl3 || app.website)} ctaLabel={app.announcementCta3 || "Learn More →"} />
                )}
              </div>
            )}

            {/* Details */}
            <div className="border-t border-border pt-6 grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted font-medium">Category</span>
                <p className="font-bold text-primary">{app.category}</p>
              </div>
              <div>
                <span className="text-muted font-medium">Provider</span>
                <p className="font-bold text-primary">{app.providerName}</p>
              </div>
              <div>
                <span className="text-muted font-medium">Location</span>
                <p className="font-bold text-primary">{app.city}, {app.state}</p>
              </div>
              {app.email && (
                <div>
                  <span className="text-muted font-medium">Email</span>
                  <p className="font-bold text-accent-hover"><a href={`/contact/trainingapp/${slug}`} className="hover:underline">Contact</a></p>
                </div>
              )}
              {app.phone && (
                <div>
                  <span className="text-muted font-medium">Phone</span>
                  <p className="font-bold text-primary">{app.phone}</p>
                </div>
              )}
            </div>

            {/* About the Author */}
            {app.aboutAuthor && (
              <div className="border-t border-border pt-6 mt-6">
                <h2 className="text-2xl md:text-3xl font-extrabold text-primary leading-tight tracking-tight mb-3">About the Author</h2>
                <InlineEditField ownerId={ownerId} listingType="trainingapp" listingId={app.id} field="aboutAuthor" value={app.aboutAuthor} tag="p" className="text-gray-600 leading-relaxed whitespace-pre-line" multiline />
              </div>
            )}

            {/* Additional Photos */}
            {photos.length > 0 && (
              <div className="border-t border-border pt-6 mt-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold text-primary uppercase tracking-tight">Photos</h3>
                  <EditSectionLink ownerId={ownerId} listingType="trainingapp" listingId={app.id} />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <PhotoGrid photos={photos} alt="App photo" />
                </div>
              </div>
            )}

            {/* Video */}
            {(app.videoUrl || (app.extraVideos && app.extraVideos.length > 0)) && (
              <div className="border-t border-border pt-6 mt-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-[family-name:var(--font-display)] text-lg sm:text-xl font-extrabold text-primary uppercase tracking-tight">Video</h3>
                  <EditSectionLink ownerId={ownerId} listingType="trainingapp" listingId={app.id} />
                </div>
                {app.videoUrl && <VideoEmbed url={app.videoUrl} />}
                {app.extraVideos && app.extraVideos.length > 0 && (
                  <div className="grid grid-cols-2 gap-4 mt-4">
                    {app.extraVideos.slice(0, 5).map((ev, i) => (
                      <div key={i}>
                        {ev.title && <p className="text-sm font-semibold text-primary mb-1.5">{ev.title}</p>}
                        <VideoEmbed url={ev.url} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <Suspense fallback={<div className="bg-white rounded-2xl p-6 shadow-sm"><div className="h-5 w-24 bg-gray-200 rounded animate-pulse mb-4" /><div className="h-20 bg-gray-200 rounded animate-pulse" /></div>}>
              <AmazonPicksStrip site="snm" placement="inline" />
              <ReviewSection listingType="trainingapp" listingId={app.id} />
            </Suspense>

            {/* Events */}
            <ListingEventsSection listingType="trainingapp" listingId={app.id} listingSlug={slug} ownerId={ownerId} />

            <ListingPostsSidebar listingType="trainingapp" listingId={app.id} slug={slug} ownerId={ownerId} />

            <FeaturedArticles />

            {/* Share */}
            <div className="border-t border-border pt-6 mt-6">
              <h4 className="text-sm font-bold mb-2.5">Share this listing</h4>
              <ShareButtons url={pageUrl} title={app.name} />
            </div>
          </div>
        </div>

        {/* ====== Sponsors ====== */}
        {app.sponsors && app.sponsors.length > 0 && (
          <div className="order-8 lg:order-none lg:col-start-2">
            <SponsorsSection sponsors={app.sponsors} />
          </div>
        )}

        <div className="mt-8"><InternalLinkBlock type="training-app" />
            <AnytimeInlineCTA /></div>
      </div>
    </>
  );
}
