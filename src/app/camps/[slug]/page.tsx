import { Suspense } from "react";
import { getCampBySlug, getCampSlugs, getListingOwner } from "@/lib/db";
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
import { AnnouncementSection } from "@/components/announcement-section";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ListingEventsSection, ListingEventsSidebar } from "@/components/listing-events-section";
import { EndedButton, EndedNotice } from "@/components/ended-notice";
import { listingEndedOn } from "@/lib/listing-past";
import { todayIso } from "@/lib/event-dates";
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

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getCampSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const camp = await getCampBySlug(slug);
  if (!camp) return {};
  const { ogMeta, ownImage } = await import("@/lib/og");
  const plainDescription = camp.description
    ? camp.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `Soccer camp in ${camp.city}, ${camp.state}`;
  return ogMeta(
    `${camp.name} | Soccer Camp in ${camp.city}, ${camp.state}`,
    plainDescription,
    ownImage(camp.imageUrl, camp.teamPhoto, camp.logo),
    `/camps/${slug}`,
  );
}

export default async function CampDetailPage({ params }: Props) {
  const { slug } = await params;

  let camp;
  try {
    camp = await getCampBySlug(slug);
  } catch {
    throw new Error("Failed to load camp details. Please try again later.");
  }
  if (!camp) notFound();

  let ownerId: string | null = null;
  try {
    ownerId = await getListingOwner("camp", slug);
  } catch {
    ownerId = null;
  }

  const ended = !!listingEndedOn(camp.dates, camp.createdAt, todayIso());
  const pageUrl = `https://myguestplayers.com/camps/${slug}`;

  const hasAnnouncements = camp.announcementHeading || camp.announcementText || camp.announcementImage ||
    camp.announcementHeading2 || camp.announcementText2 || camp.announcementImage2 ||
    camp.announcementHeading3 || camp.announcementText3 || camp.announcementImage3;

  function normalizeUrl(url?: string) {
    if (!url) return undefined;
    return url.startsWith("http") ? url : `https://${url}`;
  }
  const heroPos = camp.heroImagePosition ?? 50;
  const campPhotos = camp.photos || [];
  const videoUrl = camp.videoUrl || null;
  const register = camp.registrationUrl ? externalUrl(camp.registrationUrl) : undefined;
  const ytIdCamp = videoUrl ? (videoUrl.match(/(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([^?&\s]+)/) || [])[1] : null;

  return (
    <>
      {ytIdCamp && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "VideoObject",
            "name": `${camp.name} | Soccer Camp`,
            "description": `Watch videos from ${camp.name}, a soccer camp listed on MyGuestPlayers.`,
            "thumbnailUrl": `https://img.youtube.com/vi/${ytIdCamp}/maxresdefault.jpg`,
            "embedUrl": `https://www.youtube.com/embed/${ytIdCamp}`,
            "uploadDate": "2024-01-01",
          }) }}
        />
      )}
      <ProfileShell
        crumbs={[["Camps", "/camps"], [camp.state, `/camps?state=${encodeURIComponent(camp.state)}`], [camp.name]]}
        tools={<ManageListingButton ownerId={ownerId} listingType="camp" listingId={camp.id} />}
        save={{ href: `/camps/${slug}`, name: camp.name, kind: camp.campType || "Camp", place: `${camp.city}, ${camp.state}`, image: camp.logo || camp.teamPhoto || camp.imageUrl }}
        shareUrl={pageUrl}
        art={camp.imageUrl || camp.teamPhoto}
        artPosition={heroPos}
        logo={camp.logo}
        eyebrow={`${camp.campType || "Soccer camp"} · ${camp.state}`}
        title={<InlineEditField ownerId={ownerId} listingType="camp" listingId={camp.id} field="name" value={camp.name} tag="h1" />}
        tagline={camp.tagline ? <InlineEditField ownerId={ownerId} listingType="camp" listingId={camp.id} field="tagline" value={camp.tagline} tag="p" /> : undefined}
        where={[camp.organizerName, [camp.city, camp.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
        facts={[
          { label: "Dates", value: camp.dates },
          { label: "Ages", value: camp.ageRange },
          { label: "Price", value: camp.price },
          { label: "Gender", value: camp.gender },
          { label: "Type", value: camp.campType },
          { label: "Location", value: camp.location },
        ]}
        actions={
          <>
            {ended ? (
              <><EndedButton className="w-full sm:w-auto" /><a className="sn-btn sn-secondary" href={`/contact/camp/${slug}`}>Contact the organizer</a></>
            ) : register ? (
              <a className="sn-btn" href={register} target="_blank" rel="noopener noreferrer">Register ↗</a>
            ) : (
              <a className="sn-btn" href={`/contact/camp/${slug}`}>Contact the organizer</a>
            )}
            {!ended && register && <a className="sn-btn sn-secondary" href={`/contact/camp/${slug}`}>Ask a question</a>}
          </>
        }
        side={
          <>
            <div className="sn-actionbox">
              <h2>{ended ? "This camp has ended." : "Before you register"}</h2>
              <p>{ended ? "Ask the organizer about the next dates." : "Check the dates, age group and what is included with the organizer."}</p>
              {register && !ended ? (
                <a className="sn-btn" href={register} target="_blank" rel="noopener noreferrer">Register ↗</a>
              ) : (
                <a className="sn-btn" href={`/contact/camp/${slug}`}>Contact the organizer</a>
              )}
              {camp.phone && <p className="mt-4 mb-0"><span className="text-muted">Phone</span><br /><strong className="text-primary">{camp.phone}</strong></p>}
              {camp.email && <p className="mt-3 mb-0"><span className="text-muted">Email</span><br /><a className="font-bold" href={`/contact/camp/${slug}`}>Contact</a></p>}
              {camp.address && <p className="mt-3 mb-0"><span className="text-muted">Address</span><br /><strong className="text-primary">{camp.address}</strong></p>}
              {camp.socialMedia && (camp.socialMedia.facebook || camp.socialMedia.instagram) && (
                <div className="flex gap-4 mt-4 pt-4 border-t border-[var(--sn-line)] font-bold">
                  {camp.socialMedia.instagram && <a href={camp.socialMedia.instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}
                  {camp.socialMedia.facebook && <a href={camp.socialMedia.facebook} target="_blank" rel="noopener noreferrer">Facebook ↗</a>}
                </div>
              )}
            </div>
            <ListingEventsSidebar listingType="camp" listingId={camp.id} listingSlug={slug} ownerId={ownerId} />
            <ListingPostsSidebar listingType="camp" listingId={String(camp.id)} slug={slug} ownerId={ownerId} />
          </>
        }
      >
        {ended && <EndedNotice noun="camp" dates={camp.dates} />}

        <section>
          <SectionHead title={`About ${camp.name}`} edit={<EditSectionLink ownerId={ownerId} listingType="camp" listingId={camp.id} />} />
          {camp.description ? (
            <InlineEditField ownerId={ownerId} listingType="camp" listingId={camp.id} field="description" value={camp.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" multiline />
          ) : (
            <p className="text-muted">Ask the organizer about the schedule, coaching staff and what to bring.</p>
          )}
        </section>

        <section>
          <SectionHead title="At a glance" edit={<EditSectionLink ownerId={ownerId} listingType="camp" listingId={camp.id} />} />
          <dl className="sn-keyfacts">
            <div><dt>Dates</dt><dd><InlineEditField ownerId={ownerId} listingType="camp" listingId={camp.id} field="dates" value={camp.dates} tag="span" /></dd></div>
            <div><dt>Location</dt><dd><InlineEditField ownerId={ownerId} listingType="camp" listingId={camp.id} field="location" value={camp.location || `${camp.city}, ${camp.state}`} tag="span" /></dd></div>
            <div><dt>State</dt><dd><InlineEditField ownerId={ownerId} listingType="camp" listingId={camp.id} field="state" value={camp.state} tag="span" /></dd></div>
            {camp.organizerName && <div><dt>Organizer</dt><dd>{camp.organizerName}</dd></div>}
          </dl>
        </section>

        {hasAnnouncements && (
              <div className="space-y-4">
                {(camp.announcementHeading || camp.announcementText || camp.announcementImage) && (
                  <AnnouncementSection heading={camp.announcementHeading} text={camp.announcementText} image={camp.announcementImage} ctaUrl={normalizeUrl(camp.announcementCtaUrl)} ctaLabel={camp.announcementCta || "Learn More \u2192"} />
                )}
                {(camp.announcementHeading2 || camp.announcementText2 || camp.announcementImage2) && (
                  <AnnouncementSection heading={camp.announcementHeading2} text={camp.announcementText2} image={camp.announcementImage2} ctaUrl={normalizeUrl(camp.announcementCtaUrl2)} ctaLabel={camp.announcementCta2 || "Learn More \u2192"} />
                )}
                {(camp.announcementHeading3 || camp.announcementText3 || camp.announcementImage3) && (
                  <AnnouncementSection heading={camp.announcementHeading3} text={camp.announcementText3} image={camp.announcementImage3} ctaUrl={normalizeUrl(camp.announcementCtaUrl3)} ctaLabel={camp.announcementCta3 || "Learn More \u2192"} />
                )}
              </div>
            )}


        <ListingEventsSection listingType="camp" listingId={camp.id} listingSlug={slug} ownerId={ownerId} />

        {(campPhotos.length > 0 || videoUrl) && (
          <section>
            <SectionHead title="Photos & video" edit={<EditSectionLink ownerId={ownerId} listingType="camp" listingId={camp.id} />} />
            {campPhotos.length > 0 && (
              <div className={`grid grid-cols-2 gap-2 ${videoUrl ? "mb-3" : ""}`}>
                <PhotoGrid photos={campPhotos} alt={`${camp.name}${camp.city ? ` ${camp.city}` : ""} youth soccer, photo`} />
              </div>
            )}
            {videoUrl && <VideoEmbed url={videoUrl} />}
          </section>
        )}

        <Suspense fallback={<div className="h-24 bg-[var(--sn-ice)] rounded-2xl animate-pulse" />}>
          <AmazonPicksStrip site="snm" placement="inline" />
          <ReviewSection listingType="camp" listingId={camp.id} />
        </Suspense>

        {camp.sponsors && camp.sponsors.length > 0 && <SponsorsSection sponsors={camp.sponsors} />}

        <FeaturedArticles />
        <InternalLinkBlock type="camp" />
        <AnytimeInlineCTA />
      </ProfileShell>
    </>
  );
}
