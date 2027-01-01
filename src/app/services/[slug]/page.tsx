import { getServiceBySlug, getServiceSlugs, getListingOwner } from "@/lib/db";
import { EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { VideoEmbed, ShareButtons } from "@/components/profile-ui";
import { AnytimeInlineCTA } from "@/components/ui";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { PhotoGrid } from "@/components/photo-grid";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { AnnouncementSection } from "@/components/announcement-section";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SponsorsSection } from "@/components/sponsors-section";
import { ListingEventsSection } from "@/components/listing-events-section";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";
import { OrgFrame, OrgFacts, OrgSideImage, OrgSideFooter, type OrgFact } from "@/components/mgp/org-profile";
import { ProfileResources } from "@/components/snm/club-profile";
import { OwnerBar } from "@/components/snm/profile-client";
import { Crumbs, realImage } from "@/components/snm/cards";
import { SaveButton } from "@/components/snm/saved";
import { ShareLink } from "@/components/snm/share-link";
import { defaultListingImage } from "@/lib/mgp-default-images";
import { serviceAbout } from "@/lib/service-about";
import "../service-detail.css";

export const revalidate = 3600;

function normalizeUrl(url?: string) { return url ? (url.startsWith("http") ? url : `https://${url}`) : undefined; }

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
  const image = realImage(service.imageUrl);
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
  const path = `/services/${slug}`;
  const hint = `${service.name} ${service.category}`;
  const edit = <EditSectionLink ownerId={ownerId} listingType="service" listingId={service.id} />;

  // Same side card rows as the club, team and trainer pages (Neil 2027-01-01).
  const facts: OrgFact[] = [
    { icon: "compass", label: "Category", value: service.category },
    { icon: "user-round", label: "Provider", value: service.providerName },
    { icon: "map-pin", label: "Location", value: location || null },
    { icon: "tags", label: "Price", value: service.price || null },
    { icon: "phone", label: "Phone", value: service.phone ? <a href={`tel:${service.phone.replace(/[^\d+]/g, "")}`}>{service.phone}</a> : null },
    { icon: "share", label: "Follow", value: social.length ? (
      <span className="sp-follow">
        {social.map((s, i) => <span key={s.label}>{i > 0 && " \u00b7 "}<a href={normalizeUrl(s.href)} target="_blank" rel="noopener noreferrer">{s.label}</a></span>)}
      </span>
    ) : null },
  ];

  const offers = [
    [service.announcementHeading, service.announcementText, service.announcementImage, service.announcementCtaUrl, service.announcementCta],
    [service.announcementHeading2, service.announcementText2, service.announcementImage2, service.announcementCtaUrl2, service.announcementCta2],
    [service.announcementHeading3, service.announcementText3, service.announcementImage3, service.announcementCtaUrl3, service.announcementCta3],
  ].filter(([h, t, img]) => h || t || img);

  return (
    <OrgFrame
      before={<OwnerBar listingType="service" listingId={service.id} slug={slug} name={service.name} ownerId={ownerId} />}
      title={<InlineEditField ownerId={ownerId} listingType="service" listingId={service.id} field="name" value={service.name} tag="h1" />}
      titleText={service.name}
      pic={image}
      picIsLogo={false}
      heroImage={image || defaultListingImage(path, "inner", hint)}
      crumbs={<Crumbs items={[["Products & Services", "/services"], [service.category, `/services?category=${encodeURIComponent(service.category)}`], [service.name]]} />}
      tools={<><SaveButton item={{ href: path, name: service.name, kind: "Service", place: location, image }} withText /><ShareLink url={pageUrl} title={service.name} /></>}
      sideImage={<OrgSideImage src={image} fallback={defaultListingImage(path, "thumb", hint)} alt={service.name} />}
      side={(
        <>
          <OrgFacts facts={facts} />
          {websiteUrl && <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="mg-btn mg-primary">Visit website &rarr;</a>}
          <a href={`/contact/service/${slug}`} className={websiteUrl ? "mg-btn svc-ghost" : "mg-btn mg-primary"}>Contact provider</a>
          <div className="svc-share">
            <h2>Share this listing.</h2>
            <ShareButtons url={pageUrl} title={service.name} />
          </div>
          <OrgSideFooter />
          <div className="sp-posts sp-sideposts"><ListingPostsSidebar listingType="service" listingId={service.id} slug={slug} ownerId={ownerId} /></div>
        </>
      )}
      after={<ProfileResources />}
    >
      {offers.length > 0 && (
        <div className="an-list">
          {offers.map(([h, t, img, url, cta], i) => (
            <AnnouncementSection key={i} heading={h || "Special Offer"} text={t} image={img} ctaUrl={normalizeUrl(url || service.website)} ctaLabel={cta || "Learn More \u2192"} />
          ))}
        </div>
      )}

      {(service.description || service.tagline) && (
        <section className="mg-about" aria-labelledby="mg-about-h">
          <h2 id="mg-about-h" className="mg-disp">About {service.name}</h2>
          {service.tagline && <div className="op-tagline"><InlineEditField ownerId={ownerId} listingType="service" listingId={service.id} field="tagline" value={service.tagline} tag="p" /></div>}
          {service.description && (
            <div className="mg-about-text op-abouttext">
              <InlineEditField ownerId={ownerId} listingType="service" listingId={service.id} field="description" value={service.description} display={serviceAbout(service.description)} tag="div" className="sn-profiletext svc-about" multiline />
            </div>
          )}
        </section>
      )}

      <div className="op-owner">
        {service.aboutAuthor && (
          <section className="sp-block">
            <div className="sp-blockhead"><h2>About the author</h2>{edit}</div>
            <InlineEditField ownerId={ownerId} listingType="service" listingId={service.id} field="aboutAuthor" value={service.aboutAuthor} display={serviceAbout(service.aboutAuthor, false)} tag="div" className="sn-profiletext svc-about" multiline />
          </section>
        )}
        {photos.length > 0 && (
          <section className="sp-block">
            <div className="sp-blockhead"><h2>Photos</h2>{edit}</div>
            <div className="svc-photos"><PhotoGrid photos={photos} alt={`${service.name} photo`} /></div>
          </section>
        )}
        {service.videoUrl && (
          <section className="sp-block">
            <div className="sp-blockhead"><h2>Video</h2>{edit}</div>
            <VideoEmbed url={service.videoUrl} />
          </section>
        )}
        <ListingEventsSection listingType="service" listingId={service.id} listingSlug={slug} ownerId={ownerId} />
        <AmazonPicksStrip site="snm" placement="inline" />
        {service.sponsors && service.sponsors.length > 0 && <div className="sp-block"><SponsorsSection sponsors={service.sponsors} /></div>}
      </div>
      <InternalLinkBlock type="service" />
      <AnytimeInlineCTA />
    </OrgFrame>
  );
}
