import { Suspense } from "react";
import { getTryoutBySlug, getTryouts, getTryoutSlugs, getListingOwner } from "@/lib/db";
import { MgpCards, MgpSectionTop } from "@/components/mgp/mgp-cards";
import { isPastTryout, tryoutCard } from "@/lib/mgp-tryouts";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed, ShareButtons } from "@/components/profile-ui";
import { AnytimeInlineCTA } from "@/components/ui";
import { ProfileShell, SectionHead, externalUrl } from "@/components/snm/profile";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { AnnouncementSection } from "@/components/announcement-section";
import { FeaturedArticles } from "@/components/featured-articles";
import { PhotoGrid } from "@/components/photo-grid";
import { ClickableImage } from "@/components/clickable-image";
import { ReviewSection } from "@/components/review-section";
import { HeroImage } from "@/components/hero-image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ContactTryoutForm } from "./contact-form";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ListingEventsSection, ListingEventsSidebar } from "@/components/listing-events-section";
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
    const slugs = await getTryoutSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tryout = await getTryoutBySlug(slug);
  if (!tryout) return {};
  const { ogMeta, ownImage } = await import("@/lib/og");
const plainDescription = tryout.description
    ? tryout.description.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()
    : `Soccer tryout in ${tryout.city}, ${tryout.state}`;
    return ogMeta(
    `${tryout.name} | Soccer Tryout in ${tryout.city}, ${tryout.state}`,
    plainDescription,
    ownImage(tryout.imageUrl, tryout.teamPhoto, tryout.logo),
    `/tryouts/${slug}`,
  );
}

export default async function TryoutDetailPage({ params }: Props) {
  const { slug } = await params;

  let tryout;
  try {
    tryout = await getTryoutBySlug(slug);
  } catch {
    throw new Error("Failed to load tryout details. Please try again later.");
  }
  if (!tryout) notFound();

  let ownerId: string | null = null;
  try {
    ownerId = await getListingOwner("tryout", slug);
  } catch {
    ownerId = null;
  }

  // Also serves myguestplayers.com/tryouts/[slug] since 2026-12-29 (one shared profile design).
  const past = tryout.isPast || isPastTryout(tryout);
  const others = (await getTryouts().catch(() => []))
    .filter((o) => o.slug !== slug && !o.isPast && !isPastTryout(o))
    .sort((a, b) => Number(b.state === tryout.state) - Number(a.state === tryout.state))
    .slice(0, 3)
    .map(tryoutCard);

  const pageUrl = `https://myguestplayers.com/tryouts/${slug}`;
  const heroPos = tryout.heroImagePosition ?? 50;
  const tryoutPhotos = tryout.photos || [];
  const videoUrl = tryout.videoUrl || null;
  const register = tryout.registrationUrl ? externalUrl(tryout.registrationUrl) : undefined;

  const hasAnnouncements =
    tryout.announcementHeading || tryout.announcementText || tryout.announcementImage ||
    tryout.announcementHeading2 || tryout.announcementText2 || tryout.announcementImage2 ||
    tryout.announcementHeading3 || tryout.announcementText3 || tryout.announcementImage3;

  function normalizeUrl(url?: string) {
    if (!url) return undefined;
    return url.startsWith("http") ? url : `https://${url}`;
  }

  return (
    <ProfileShell
      crumbs={[["Tryouts", "/tryouts"], [tryout.state, `/tryouts?state=${encodeURIComponent(tryout.state)}`], [tryout.name]]}
      tools={<ManageListingButton ownerId={ownerId} listingType="tryout" listingId={tryout.id} />}
      save={{ href: `/tryouts/${slug}`, name: tryout.name, kind: tryout.tryoutType || "Tryout", place: `${tryout.city}, ${tryout.state}`, image: tryout.logo || tryout.teamPhoto || tryout.imageUrl }}
      shareUrl={pageUrl}
      art={tryout.imageUrl || tryout.teamPhoto || tryout.previewImage}
      artPosition={heroPos}
      logo={tryout.logo}
      eyebrow={`${tryout.tryoutType || "Tryout"} · ${tryout.state}`}
      title={<InlineEditField ownerId={ownerId} listingType="tryout" listingId={tryout.id} field="name" value={tryout.name} tag="h1" />}
      tagline={tryout.tagline ? <InlineEditField ownerId={ownerId} listingType="tryout" listingId={tryout.id} field="tagline" value={tryout.tagline} tag="p" /> : undefined}
      where={[tryout.organizerName, tryout.clubName, [tryout.city, tryout.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
      badges={past ? [{ label: "Past tryout" }] : []}
      facts={[
        { label: "Dates", value: tryout.dates },
        { label: "Time", value: tryout.time },
        { label: "Ages", value: tryout.ageGroup },
        { label: "Gender", value: tryout.gender },
        { label: "Cost", value: tryout.cost },
        { label: "Location", value: tryout.location },
      ]}
      actions={
        <>
          {register ? (
            <a className="sn-btn" href={register} target="_blank" rel="noopener noreferrer">Register ↗</a>
          ) : (
            <a className="sn-btn" href="#contact">Contact the organizer</a>
          )}
          {tryout.website && <a className="sn-btn sn-secondary" href={externalUrl(tryout.website)} target="_blank" rel="noopener noreferrer">Website ↗</a>}
        </>
      }
      side={
        <>
          <div className="sn-actionbox">
            <h2>Before tryout day</h2>
            <p>Confirm the date, time, age group and what to bring with the organizer.</p>
            {register ? (
              <a className="sn-btn" href={register} target="_blank" rel="noopener noreferrer">Register ↗</a>
            ) : (
              <a className="sn-btn" href="#contact">Contact the organizer</a>
            )}
            {tryout.phone && <p className="mt-4 mb-0"><span className="text-muted">Phone</span><br /><strong className="text-primary">{tryout.phone}</strong></p>}
            {tryout.email && <p className="mt-3 mb-0"><span className="text-muted">Email</span><br /><a className="font-bold" href="#contact">Contact</a></p>}
            {tryout.address && <p className="mt-3 mb-0"><span className="text-muted">Address</span><br /><strong className="text-primary">{tryout.address}</strong></p>}
            {tryout.socialMedia && (tryout.socialMedia.facebook || tryout.socialMedia.instagram) && (
              <div className="flex gap-4 mt-4 pt-4 border-t border-[var(--sn-line)] font-bold">
                {tryout.socialMedia.instagram && <a href={tryout.socialMedia.instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}
                {tryout.socialMedia.facebook && <a href={tryout.socialMedia.facebook} target="_blank" rel="noopener noreferrer">Facebook ↗</a>}
              </div>
            )}
          </div>
          <ListingPostsSidebar listingType="tryout" listingId={String(tryout.id)} slug={slug} ownerId={ownerId} />
          <ListingEventsSidebar listingType="tryout" listingId={String(tryout.id)} listingSlug={slug} ownerId={ownerId} />
        </>
      }
    >
      <section>
        <SectionHead title="About this tryout" edit={<EditSectionLink ownerId={ownerId} listingType="tryout" listingId={tryout.id} />} />
        {tryout.description ? (
          <InlineEditField ownerId={ownerId} listingType="tryout" listingId={tryout.id} field="description" value={tryout.description} tag="div" className="sn-profiletext whitespace-pre-line [&>p]:mb-3 [&>p:last-child]:mb-0" multiline />
        ) : (
          <p className="text-muted">Ask the organizer what to bring and how players are evaluated.</p>
        )}
      </section>

      {hasAnnouncements && (
        <div className="space-y-4">
                {(tryout.announcementHeading || tryout.announcementText || tryout.announcementImage) && (
                  <AnnouncementSection heading={tryout.announcementHeading} text={tryout.announcementText} image={tryout.announcementImage} ctaUrl={normalizeUrl(tryout.announcementCtaUrl || tryout.website)} ctaLabel={tryout.announcementCta || "Learn More →"} />
                )}
                {(tryout.announcementHeading2 || tryout.announcementText2 || tryout.announcementImage2) && (
                  <AnnouncementSection heading={tryout.announcementHeading2} text={tryout.announcementText2} image={tryout.announcementImage2} ctaUrl={normalizeUrl(tryout.announcementCtaUrl2 || tryout.website)} ctaLabel={tryout.announcementCta2 || "Learn More →"} />
                )}
                {(tryout.announcementHeading3 || tryout.announcementText3 || tryout.announcementImage3) && (
                  <AnnouncementSection heading={tryout.announcementHeading3} text={tryout.announcementText3} image={tryout.announcementImage3} ctaUrl={normalizeUrl(tryout.announcementCtaUrl3 || tryout.website)} ctaLabel={tryout.announcementCta3 || "Learn More →"} />
                )}
        </div>
      )}

      {(tryoutPhotos.length > 0 || videoUrl) && (
        <section>
          <SectionHead title="Photos & video" edit={<EditSectionLink ownerId={ownerId} listingType="tryout" listingId={tryout.id} />} />
          {tryoutPhotos.length > 0 && (
            <div className={`grid grid-cols-2 gap-2 ${videoUrl ? "mb-3" : ""}`}>
              <PhotoGrid photos={tryoutPhotos} alt={`${tryout.name}${tryout.city ? ` ${tryout.city}` : ""} youth soccer, photo`} />
            </div>
          )}
          {videoUrl && <VideoEmbed url={videoUrl} />}
        </section>
      )}

      <ListingEventsSection listingType="tryout" listingId={tryout.id} listingSlug={slug} ownerId={ownerId} />

      <section id="contact" className="sn-sidecard scroll-mt-24">
        <SectionHead title="Contact the organizer" />
        <p className="text-muted mb-5">Have questions about this tryout? Send a message to the organizer.</p>
        <ContactTryoutForm tryoutName={tryout.name} slug={slug} />
      </section>

      {others.length > 0 && (
        <section>
          <MgpSectionTop title="More upcoming tryouts." href="/tryouts" cta="All tryouts" />
          <MgpCards items={others} />
        </section>
      )}

      <Suspense fallback={<div className="h-24 bg-[var(--sn-ice)] rounded-2xl animate-pulse" />}>
        <AmazonPicksStrip site="snm" placement="inline" />
        <ReviewSection listingType="tryout" listingId={tryout.id} />
      </Suspense>

      {tryout.sponsors && tryout.sponsors.length > 0 && <SponsorsSection sponsors={tryout.sponsors} />}

      <FeaturedArticles />
      <InternalLinkBlock type="tryout" />
      <AnytimeInlineCTA />
    </ProfileShell>
  );
}
