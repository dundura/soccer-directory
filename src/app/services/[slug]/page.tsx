import { Suspense } from "react";
import { getServiceBySlug, getServiceSlugs, getListingOwner } from "@/lib/db";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed, ShareButtons } from "@/components/profile-ui";
import { AnytimeInlineCTA } from "@/components/ui";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { FeaturedArticles } from "@/components/featured-articles";
import { PhotoGrid } from "@/components/photo-grid";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ReviewSection } from "@/components/review-section";
import { AnnouncementSection } from "@/components/announcement-section";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingEventsSection } from "@/components/listing-events-section";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";
import "../service-detail.css";

export const revalidate = 3600;

function normalizeUrl(url?: string) { return url ? (url.startsWith("http") ? url : `https://${url}`) : undefined; }
const DEFAULT_IMAGE = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/news_soccer08_16-9-ratio.webp";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getServiceSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  if (!service) return {};
  const { ogMeta } = await import("@/lib/og");
const plainDescription = service.description
    ? service.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `${service.category} by ${service.providerName}`;
    return ogMeta(
    `${service.name} | Products & Services | MyGuestPlayers`,
    plainDescription,
    service.previewImage || service.imageUrl,
    `/services/${slug}`,
  );
}

export default async function ServiceDetailPage({ params }: Props) {
  const { slug } = await params;

  let service;
  try {
    service = await getServiceBySlug(slug);
  } catch {
    throw new Error("Failed to load service details. Please try again later.");
  }
  if (!service) notFound();

  let ownerId: string | null = null;
  try {
    ownerId = await getListingOwner("service", slug);
  } catch {
    ownerId = null;
  }

  const pageUrl = `https://myguestplayers.com/services/${slug}`;
  const image = service.imageUrl || DEFAULT_IMAGE;
  let photos: string[] = [];
  if (service.photos && service.photos.length > 0) {
    photos = service.photos;
  }

  const websiteUrl = normalizeUrl(service.website);
  const social = [
    { href: service.socialMedia?.facebook, label: "Facebook" },
    { href: service.socialMedia?.instagram, label: "Instagram" },
    { href: service.socialMedia?.linkedin, label: "LinkedIn" },
    { href: service.socialMedia?.twitter, label: "X / Twitter" },
  ].filter((s): s is { href: string; label: string } => !!s.href);
  const location = [service.city, service.state].filter(Boolean).join(", ");

  return (
    <div className="svc-page">
      {/* Breadcrumb */}
      <div className="svc-crumbs">
        <div>
          <a href="/services">Products &amp; Services</a>
          {" \u203A "}
          <span>{service.category}</span>
          {" \u203A "}
          <span>{service.name}</span>
        </div>
        <ManageListingButton ownerId={ownerId} listingType="service" listingId={service.id} />
      </div>

      {/* Hero: name, provider, buttons + product image */}
      <section className="svc-hero">
        <div className="svc-hero-text">
          <span className="svc-pill">{service.category}</span>
          <InlineEditField ownerId={ownerId} listingType="service" listingId={service.id} field="name" value={service.name} tag="h1" className="svc-title" />
          {service.tagline && (
            <InlineEditField ownerId={ownerId} listingType="service" listingId={service.id} field="tagline" value={service.tagline} tag="p" className="svc-tagline" />
          )}
          <p className="svc-by">
            <span>by {service.providerName}</span>
            {location && (
              <span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>
                {location}
              </span>
            )}
          </p>
          {service.price && <div className="svc-price">{service.price}</div>}
          <div className="svc-actions">
            {websiteUrl && (
              <a href={websiteUrl} target="_blank" rel="noopener" className="svc-btn svc-btn-red">Visit Website &rarr;</a>
            )}
            <a href={`/contact/service/${slug}`} className="svc-btn svc-btn-ghost">Contact Provider</a>
          </div>
        </div>
        <div className="svc-hero-media">
          <img src={image} alt={service.name} />
        </div>
      </section>

      <div className="svc-body">
        <div className="svc-main">
          {service.description && (
            <section className="svc-card">
              <div className="svc-card-head"><h2 className="svc-h2">About {service.name}.</h2></div>
              <InlineEditField ownerId={ownerId} listingType="service" listingId={service.id} field="description" value={service.description} tag="div" className="svc-prose" multiline />
            </section>
          )}

          {/* Special Offers */}
          {(service.announcementHeading || service.announcementText || service.announcementImage || service.announcementHeading2 || service.announcementText2 || service.announcementImage2 || service.announcementHeading3 || service.announcementText3 || service.announcementImage3) && (
            <div className="svc-offers">
              {(service.announcementHeading || service.announcementText || service.announcementImage) && (
                <AnnouncementSection heading={service.announcementHeading || "Special Offer"} text={service.announcementText} image={service.announcementImage} ctaUrl={normalizeUrl(service.announcementCtaUrl || service.website)} ctaLabel={service.announcementCta || "Learn More →"} />
              )}
              {(service.announcementHeading2 || service.announcementText2 || service.announcementImage2) && (
                <AnnouncementSection heading={service.announcementHeading2 || "Special Offer"} text={service.announcementText2} image={service.announcementImage2} ctaUrl={normalizeUrl(service.announcementCtaUrl2 || service.website)} ctaLabel={service.announcementCta2 || "Learn More →"} />
              )}
              {(service.announcementHeading3 || service.announcementText3 || service.announcementImage3) && (
                <AnnouncementSection heading={service.announcementHeading3 || "Special Offer"} text={service.announcementText3} image={service.announcementImage3} ctaUrl={normalizeUrl(service.announcementCtaUrl3 || service.website)} ctaLabel={service.announcementCta3 || "Learn More →"} />
              )}
            </div>
          )}

          {/* About the Author */}
          {service.aboutAuthor && (
            <section className="svc-card">
              <div className="svc-card-head"><h2 className="svc-h2">About the Author.</h2></div>
              <InlineEditField ownerId={ownerId} listingType="service" listingId={service.id} field="aboutAuthor" value={service.aboutAuthor} tag="div" className="svc-prose" multiline />
            </section>
          )}

          {/* Additional Photos */}
          {photos.length > 0 && (
            <section className="svc-card">
              <div className="svc-card-head">
                <h2 className="svc-h2">Photos.</h2>
                <EditSectionLink ownerId={ownerId} listingType="service" listingId={service.id} />
              </div>
              <div className="svc-photos">
                <PhotoGrid photos={photos} alt="Service photo" />
              </div>
            </section>
          )}

          {/* Video */}
          {service.videoUrl && (
            <section className="svc-card">
              <div className="svc-card-head">
                <h2 className="svc-h2">Video.</h2>
                <EditSectionLink ownerId={ownerId} listingType="service" listingId={service.id} />
              </div>
              <VideoEmbed url={service.videoUrl} />
            </section>
          )}
        </div>

        <aside className="svc-side">
          {/* Details */}
          <section className="svc-card">
            <h2 className="svc-h3">Details.</h2>
            <dl className="svc-details">
              <div><dt>Category</dt><dd>{service.category}</dd></div>
              <div><dt>Provider</dt><dd>{service.providerName}</dd></div>
              {location && <div><dt>Location</dt><dd>{location}</dd></div>}
              {service.email && <div><dt>Email</dt><dd><a href={`/contact/service/${slug}`}>Contact</a></dd></div>}
              {service.phone && <div><dt>Phone</dt><dd>{service.phone}</dd></div>}
            </dl>
            {social.length > 0 && (
              <div className="svc-social">
                {social.map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener">{s.label}</a>
                ))}
              </div>
            )}
          </section>

          {/* Share */}
          <section className="svc-card">
            <h2 className="svc-h3">Share this listing.</h2>
            <ShareButtons url={pageUrl} title={service.name} />
          </section>
        </aside>
      </div>

      <div className="svc-after">
        <Suspense fallback={<div className="bg-white rounded-2xl p-6 shadow-sm"><div className="h-5 w-24 bg-gray-200 rounded animate-pulse mb-4" /><div className="h-20 bg-gray-200 rounded animate-pulse" /></div>}>
          <AmazonPicksStrip site="snm" placement="inline" />
          <ReviewSection listingType="service" listingId={service.id} />
        </Suspense>

        {/* ====== Sponsors ====== */}
        {service.sponsors && service.sponsors.length > 0 && (
          <SponsorsSection sponsors={service.sponsors} />
        )}

        {/* Events */}
        <ListingEventsSection listingType="service" listingId={service.id} listingSlug={slug} ownerId={ownerId} />

        <FeaturedArticles />
        <ListingPostsSidebar listingType="service" listingId={service.id} slug={slug} ownerId={ownerId} />
        <div><InternalLinkBlock type="service" />
          <AnytimeInlineCTA /></div>
      </div>
    </div>
  );
}
