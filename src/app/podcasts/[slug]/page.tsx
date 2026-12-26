import { getPodcastBySlug, getPodcastSlugs, getListingOwner, getUserById } from "@/lib/db";
import { ReadMore } from "@/components/read-more";
import { fetchRssEpisodes } from "@/lib/rss";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { VideoEmbed, PhotoGallery } from "@/components/profile-ui";
import { ManageListingButton, EditSectionLink } from "@/components/manage-listing-button";
import { InlineEditField } from "@/components/inline-edit";
import { FeaturedArticles } from "@/components/featured-articles";
import { ListingPostsSidebar } from "@/components/listing-posts";
import { ContactPodcastForm } from "./contact-form";
import { PodcastExperience, type PodEpisode } from "./podcast-experience";
import "./podcast.css";
import { ReviewSection } from "@/components/review-section";
import { AnytimeInlineCTA } from "@/components/ui";
import { InternalLinkBlock } from "@/components/internal-link-block";
import { SponsorsSection } from "@/components/sponsors-section";
import { PodcastTopicsSection } from "@/components/podcast-topics";
import { ListingEventsSection, ListingEventsSidebar } from "@/components/listing-events-section";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  try {
    const slugs = await getPodcastSlugs();
    return slugs.map((slug) => ({ slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const podcast = await getPodcastBySlug(slug);
  if (!podcast) return {};
  const { ogMeta, ownImage } = await import("@/lib/og");
  return ogMeta(
    `${podcast.name} — ${podcast.category} Podcast`,
    podcast.description || `${podcast.category} podcast hosted by ${podcast.hostName} from ${podcast.city}, ${podcast.state}.`,
    ownImage(podcast.teamPhoto, podcast.imageUrl),
    `/podcasts/${slug}`,
  );
}

export default async function PodcastPage({ params }: Props) {
  const { slug } = await params;
  const podcast = await getPodcastBySlug(slug);
  if (!podcast) notFound();

  const ownerId = await getListingOwner("podcast", slug);
  const ownerUser = ownerId ? await getUserById(ownerId) : null;
  const ownerEmail = ownerUser?.email ?? null;
  const rssEpisodes = podcast.rssFeedUrl ? await fetchRssEpisodes(podcast.rssFeedUrl, 60) : [];

  const sidebarImage = podcast.previewImage || podcast.imageUrl || podcast.logo || (podcast.teamPhoto && !podcast.teamPhoto.startsWith("data:") ? podcast.teamPhoto : null);
  const art = podcast.logo || podcast.previewImage || podcast.imageUrl || (podcast.teamPhoto && !podcast.teamPhoto.startsWith("data:") && !podcast.teamPhoto.startsWith("color:") ? podcast.teamPhoto : null) || rssEpisodes[0]?.image || null;
  const website = podcast.website ? (podcast.website.startsWith("http") ? podcast.website : `https://${podcast.website}`) : undefined;
  const followUrl = podcast.followUrl ? (podcast.followUrl.startsWith("http") ? podcast.followUrl : `https://${podcast.followUrl}`) : undefined;

  const episodes: PodEpisode[] = rssEpisodes.map((e) => {
    const d = new Date(e.pubDate);
    return {
      title: e.title,
      url: e.url,
      date: isNaN(+d) ? "" : d.toISOString().slice(0, 10),
      duration: parseDuration(e.duration),
      ...(e.audio ? { audio: e.audio } : {}),
      ...(e.image ? { image: e.image } : {}),
      ...(e.description ? { summary: e.description } : {}),
    };
  });
  const picks = (podcast.topEpisodes || []).filter((ep) => ep.url && ep.title).map((ep) => ({ title: ep.title, url: ep.url, ...(ep.description ? { description: ep.description } : {}) }));
  const videoUrls = [podcast.videoUrl, podcast.videoUrl2, podcast.videoUrl3].filter(Boolean) as string[];

  const facts = [
    { label: "Host", value: podcast.hostName },
    { label: "Category", value: podcast.category },
    { label: "Location", value: [podcast.city, podcast.state].filter(Boolean).join(", ") },
    ...(website ? [{ label: "Website", value: "Visit website ↗", href: website }] : []),
    ...(podcast.rssFeedUrl ? [{ label: "All episodes", value: "Subscribe ↗", href: website || podcast.rssFeedUrl }] : []),
    ...(podcast.phone ? [{ label: "Phone", value: podcast.phone }] : []),
    ...(podcast.email ? [{ label: "Email", value: "Contact", href: `/contact/podcast/${slug}`, internal: true }] : []),
  ].filter((f) => f.value);

  const hostCard = (podcast.hostBio || ownerId) ? (
    <section className="pod-host" id="host">
      {podcast.hostImage && <img src={podcast.hostImage} alt={podcast.hostHeading || `Meet the host, ${podcast.hostName}`} loading="lazy" />}
      <div>
        <p className="pod-label">Meet the host</p>
        <InlineEditField ownerId={ownerId} listingType="podcast" listingId={podcast.id} field="hostHeading" value={podcast.hostHeading || podcast.hostName || "Meet the Host"} tag="h2" />
        <ReadMore lines={6}>
          <InlineEditField ownerId={ownerId} listingType="podcast" listingId={podcast.id} field="hostBio" value={podcast.hostBio || ""} tag="p" className="whitespace-pre-line break-words" multiline />
        </ReadMore>
        <a className="join" href="#be-a-guest">Be a guest</a>
        <a className="pod-topic" href="#be-a-guest">Contact the host</a>
      </div>
    </section>
  ) : (
    <section className="pod-host">
      <div>
        <p className="pod-label">The show</p>
        <h2>{podcast.hostName ? `Hosted by ${podcast.hostName}` : podcast.name}</h2>
        <a className="join" href="#be-a-guest">Be a guest</a>
        <a className="pod-topic" href="#be-a-guest">Contact the host</a>
      </div>
    </section>
  );

  return (
    <>
      <PodcastExperience
        storageKey={`snm.podcast.${slug}.saved`}
        crumbs={<><a href="/">Home</a><span aria-hidden="true">/</span><a href="/podcasts">Podcasts</a><span aria-hidden="true">/</span><span>{podcast.name}</span></>}
        owner={ownerId ? <ManageListingButton listingType="podcast" listingId={podcast.id} ownerId={ownerId} ownerEmail={ownerEmail} /> : undefined}
        art={art}
        artAlt={podcast.name}
        title={
          <>
            <InlineEditField ownerId={ownerId} listingType="podcast" listingId={podcast.id} field="name" value={podcast.name} tag="h1" />
            {podcast.tagline && <InlineEditField ownerId={ownerId} listingType="podcast" listingId={podcast.id} field="tagline" value={podcast.tagline} tag="p" className="pod-meta" />}
          </>
        }
        meta={[podcast.hostName && `Hosted by ${podcast.hostName}`, [podcast.city, podcast.state].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
        about={podcast.description ? (
          <div className="pod-latest-box">
            <ReadMore lines={4}>
            <InlineEditField ownerId={ownerId} listingType="podcast" listingId={podcast.id} field="description" value={podcast.description} tag="div" className="text-[#dce8f4] whitespace-pre-line [&>p]:mb-2" multiline />
            </ReadMore>
          </div>
        ) : undefined}
        platforms={[
          ...(website ? [{ label: "Listen", href: website }] : []),
          ...(followUrl ? [{ label: "Follow", href: followUrl }] : []),
          { label: "Request a topic", href: "#be-a-guest" },
        ]}
        episodes={episodes}
        picks={picks}
        videoCount={videoUrls.length}
        videos={videoUrls.map((u) => <VideoEmbed key={u} url={u} />)}
        moreUrl={website || podcast.rssFeedUrl || undefined}
        side={
          <>
            {hostCard}
            {facts.length > 0 && (
              <dl className="pod-facts">
                {facts.map((f) => (
                  <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd>{"href" in f && f.href ? <a href={f.href} {...("internal" in f ? {} : { target: "_blank", rel: "noopener noreferrer" })}>{f.value}</a> : f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {podcast.socialMedia && (podcast.socialMedia.facebook || podcast.socialMedia.instagram) && (
              <div className="flex gap-5 font-bold">
                {podcast.socialMedia.instagram && <a href={podcast.socialMedia.instagram} target="_blank" rel="noopener noreferrer">Instagram ↗</a>}
                {podcast.socialMedia.facebook && <a href={podcast.socialMedia.facebook} target="_blank" rel="noopener noreferrer">Facebook ↗</a>}
              </div>
            )}
            <ListingEventsSidebar listingType="podcast" listingId={podcast.id} listingSlug={slug} ownerId={ownerId} />
          </>
        }
      />

      <div className="sn-pod">
        <div className="wrap pod-below sn-flatcards">
          {episodes.length > 0 && podcast.description && (
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2>About the show</h2>
                <EditSectionLink ownerId={ownerId} listingType="podcast" listingId={podcast.id} />
              </div>
              <ReadMore lines={6}>
              <InlineEditField ownerId={ownerId} listingType="podcast" listingId={podcast.id} field="description" value={podcast.description} tag="div" className="text-[1.05rem] leading-relaxed text-[#334f69] whitespace-pre-line [&>p]:mb-2 [&>p:last-child]:mb-0" multiline />
              </ReadMore>
            </section>
          )}

          <div id="topics">
            <PodcastTopicsSection podcastId={podcast.id} podcastSlug={slug} ownerId={ownerId} />
          </div>

          <div id="special-events">
            <ListingEventsSection listingType="podcast" listingId={podcast.id} listingSlug={slug} ownerId={ownerId} />
          </div>

          {podcast.photos && podcast.photos.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <h2>Photos</h2>
                <EditSectionLink ownerId={ownerId} listingType="podcast" listingId={podcast.id} />
              </div>
              <PhotoGallery photos={podcast.photos} imagePosition={podcast.imagePosition} />
            </section>
          )}

          <ListingPostsSidebar listingType="podcast" listingId={podcast.id} slug={slug} ownerId={ownerId} />
        </div>

        {/* Guest request: the listing's existing form and delivery, unchanged. */}
        <section className="pod-guest" id="be-a-guest" aria-labelledby="guest-heading">
          <div className="wrap">
            <div className="pod-guest-copy">
              <p className="pod-label">{podcast.name}</p>
              <h2 id="guest-heading">Be a guest on this podcast</h2>
              <p>Have a story to share or expertise to offer? Reach out to appear on {podcast.name}.</p>
              <EditSectionLink ownerId={ownerId} listingType="podcast" listingId={podcast.id} />
            </div>
            <div className="pod-guest-card">
              <ContactPodcastForm podcastName={podcast.name} slug={slug} />
            </div>
          </div>
        </section>

        <div className="wrap pod-below sn-flatcards pt-10">
          <AmazonPicksStrip site="snm" placement="inline" />
          <ReviewSection listingType="podcast" listingId={podcast.id} />
          {podcast.sponsors && podcast.sponsors.length > 0 && <SponsorsSection sponsors={podcast.sponsors} />}
          <FeaturedArticles />
          <InternalLinkBlock type="podcast" />
          <AnytimeInlineCTA />
        </div>
      </div>
    </>
  );
}

/** "00:43:13", "43:13" or seconds -> seconds. */
function parseDuration(d?: string): number {
  if (!d) return 0;
  if (/^\d+$/.test(d.trim())) return Number(d);
  return d.split(":").map(Number).reduce((acc, n) => (Number.isFinite(n) ? acc * 60 + n : acc), 0);
}
