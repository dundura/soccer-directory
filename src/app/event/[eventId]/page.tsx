import { getListingNameById, getListingSlugById, getListingOwnerIdById } from "@/lib/db";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ShareButtons } from "@/components/profile-ui";
import { EventEdit } from "./event-edit";
import { parseDayRange, dayRangeEnded, formatDayRange } from "@/lib/event-dates";
import { safeHttpUrl } from "@/lib/safe-url";

export const revalidate = 3600;

const TYPE_PATHS: Record<string, string> = {
  club: "clubs", team: "teams", trainer: "trainers", camp: "camps", tournament: "tournaments",
  futsal: "futsal", podcast: "podcasts", service: "services", tryout: "tryouts",
  specialevent: "special-events", guest: "guest-play", fbgroup: "facebook-groups",
  youtube: "youtube-channels", trainingapp: "training-apps", blog: "blogs",
  recruiter: "college-recruiting", instagrampage: "instagram-pages", tiktokpage: "tiktok-pages",
  soccerbook: "books-and-authors", photovideo: "photo-video-services", player: "players",
  scrimmage: "scrimmages", marketplace: "shop", ebook: "ebooks", giveaway: "giveaways",
};

async function getEvent(eventId: string) {
  const { neon } = await import("@neondatabase/serverless");
  const sql2 = neon(process.env.DATABASE_URL!);
  let rows = await sql2`SELECT * FROM listing_events WHERE slug = ${eventId} LIMIT 1`;
  if (!rows[0]) rows = await sql2`SELECT * FROM listing_events WHERE id = ${eventId} LIMIT 1`;
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    id: r.id as string, listingType: r.listing_type as string, listingId: r.listing_id as string,
    title: r.title as string, slug: r.slug as string | undefined,
    description: r.description as string | undefined, previewImage: r.preview_image as string | undefined,
    eventDate: r.event_date as string | undefined, eventTime: r.event_time as string | undefined,
    address: r.address as string | undefined, location: r.location as string | undefined,
    website: r.website as string | undefined, contactEmail: r.contact_email as string | undefined,
    // Typed-event fields (club/team events, 2026-12-19); absent on older rows and before the columns exist.
    eventType: (r.event_type as string | null) || undefined, endDate: (r.end_date as string | null) || undefined,
    price: (r.price as string | null) || undefined, ages: (r.ages as string | null) || undefined,
    gender: (r.gender as string | null) || undefined, registerUrl: (r.register_url as string | null) || undefined,
  };
}

type Props = { params: Promise<{ eventId: string }> };

/** The host club or team: its photo and logo are the event's default picture (Neil 2026-12-19). */
async function getHostArt(type: string, id: string): Promise<{ image?: string; logo?: string }> {
  if (type !== "club" && type !== "team") return {};
  try {
    const { neon } = await import("@neondatabase/serverless");
    const sql2 = neon(process.env.DATABASE_URL!);
    const rows = type === "club"
      ? await sql2`SELECT image_url, team_photo, logo FROM clubs WHERE id = ${id} LIMIT 1`
      : await sql2`SELECT image_url, team_photo, logo FROM teams WHERE id = ${id} LIMIT 1`;
    const r = rows[0] || {};
    const url = (v: unknown) => (typeof v === "string" && /^https?:\/\//i.test(v) ? v : undefined);
    return { image: url(r.image_url) || url(r.team_photo), logo: url(r.logo) };
  } catch { return {}; }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { eventId } = await params;
  const event = await getEvent(eventId);
  if (!event) return {};
  const listingName = await getListingNameById(event.listingType, event.listingId) || "";
  return {
    title: `${event.title} | ${listingName} | Soccer Near Me`,
    description: event.description || `${event.title} - ${listingName}`,
    openGraph: {
      title: `${event.title} | ${listingName}`,
      description: event.description || `${event.title} - event from ${listingName}`,
      images: event.previewImage ? [event.previewImage] : undefined, // host photo is added on the page itself
    },
  };
}

export default async function EventPage({ params }: Props) {
  const { eventId } = await params;
  const event = await getEvent(eventId);
  if (!event) notFound();

  const listingName = await getListingNameById(event.listingType, event.listingId) || "Listing";
  const listingSlug = await getListingSlugById(event.listingType, event.listingId) || "";
  const ownerId = await getListingOwnerIdById(event.listingType, event.listingId).catch(() => null);
  const pathPrefix = TYPE_PATHS[event.listingType] || event.listingType;
  const pageUrl = `https://www.soccer-near-me.com/event/${event.slug || event.id}`;
  // Expired events keep their URL; the page says so and points to the organizer's current events.
  const range = parseDayRange(event.endDate ? `${event.eventDate || ""} ${event.endDate}` : event.eventDate);
  const ended = dayRangeEnded(range);
  const isoDates = /^\d{4}-\d{2}-\d{2}$/.test(event.eventDate || "");
  const when = isoDates ? formatDayRange(range) : event.eventDate;
  const who = [event.ages, event.gender].filter(Boolean).join(" ");
  const registerUrl = safeHttpUrl(event.registerUrl);
  const host = await getHostArt(event.listingType, event.listingId);
  const heroImage = event.previewImage || host.image;
  const upcomingHref = listingSlug ? `/${pathPrefix}/${listingSlug}${event.listingType === "club" || event.listingType === "team" ? "#events" : ""}` : `/${pathPrefix}`;

  return (
    <>
      {/* Breadcrumb */}
      <div className="max-w-[1160px] mx-auto px-6 py-3.5 text-sm text-muted">
        <a href={`/${pathPrefix}`} className="text-primary hover:underline capitalize">{pathPrefix}</a>
        {" › "}
        <a href={`/${pathPrefix}/${listingSlug}`} className="text-primary hover:underline">{listingName}</a>
        {" › "}
        <span>{event.title}</span>
      </div>

      {/* Navy hero like the club/team profiles: the flyer, or the host's own photo, on the right */}
      <section className={`sp-hero ${heroImage ? "" : "sp-nophoto"}`} aria-labelledby="eventTitle">
        <div className="sn-wrap sp-heroin">
          {heroImage && (
            <div className="sp-heroimg">
              <img src={heroImage} alt={event.previewImage ? `${event.title} flyer` : `${listingName}`} style={event.previewImage ? { objectFit: "contain", background: "#0b2949" } : undefined} />
            </div>
          )}
          <div className="sp-herotext">
            <div className="sp-identity">
              {host.logo && <div className="sp-mark"><img src={host.logo} alt={`${listingName} logo`} /></div>}
              <div className="sp-title"><h1 id="eventTitle">{event.title}</h1></div>
            </div>
            <p className="sp-offer">
              {event.eventType && <strong>{event.eventType} · </strong>}
              Hosted by <a href={`/${pathPrefix}/${listingSlug}`} className="underline underline-offset-4">{listingName}</a>
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-[900px] mx-auto px-6 py-6">
        <EventEdit event={event} ownerId={ownerId} />
        <div className="bg-white rounded-2xl border border-border overflow-hidden mb-6">
          {event.previewImage && (
            <a href={event.previewImage} target="_blank" rel="noopener noreferrer" className="block text-sm font-semibold text-accent px-6 pt-5 sm:px-8">View the flyer full size ↗</a>
          )}
          <div className="p-6 sm:p-8">
            {ended && (
              <p className="mb-5 rounded-xl bg-[#f3f7fb] border border-border px-4 py-3 text-sm text-primary">
                <strong>This event has ended.</strong>{" "}
                <a href={upcomingHref} className="font-semibold text-accent hover:underline">See upcoming events from {listingName} →</a>
              </p>
            )}

            {/* Date/Time/Location */}
            <div className="space-y-2 mb-5">
              {event.eventDate && (
                <div className="flex items-center gap-2 text-sm">
                  <svg className="w-4 h-4 text-accent flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  <span className="font-semibold text-primary">{when}{event.eventTime ? ` at ${event.eventTime}` : ""}</span>
                </div>
              )}
              {who && (
                <div className="flex items-center gap-2 text-sm">
                  <svg className="w-4 h-4 text-accent flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.36-1.86M17 20H7m10 0v-2c0-.66-.13-1.28-.36-1.86M7 20H2v-2a3 3 0 015.36-1.86M7 20v-2c0-.66.13-1.28.36-1.86m0 0a5 5 0 019.28 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <span className="font-semibold text-primary"><span className="sr-only">Players: </span>{who}</span>
                </div>
              )}
              {event.price && (
                <div className="flex items-center gap-2 text-sm">
                  <svg className="w-4 h-4 text-accent flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5a2 2 0 011.41.59l7 7a2 2 0 010 2.82l-7 7a2 2 0 01-2.82 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" /></svg>
                  <span className="font-semibold text-primary"><span className="sr-only">Price: </span>{event.price}</span>
                </div>
              )}
              {event.location && (
                <div className="flex items-center gap-2 text-sm">
                  <svg className="w-4 h-4 text-accent flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
                  <span className="text-primary">{event.location}</span>
                </div>
              )}
              {event.address && (
                <div className="flex items-center gap-2 text-sm">
                  <svg className="w-4 h-4 text-muted flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                  <span className="text-muted">{event.address}</span>
                </div>
              )}
            </div>

            {/* Description */}
            {event.description && (
              <div className="mb-6">
                <p className="text-primary leading-relaxed whitespace-pre-line">{event.description}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3 mb-6">
              {registerUrl && !ended && (
                <a href={registerUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-accent text-white font-semibold text-sm hover:bg-accent-hover transition-colors">
                  Register ↗
                </a>
              )}
              {event.website && (
                <a
                  href={event.website.startsWith("http") ? event.website : `https://${event.website}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-accent text-white font-semibold text-sm hover:bg-accent-hover transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                  Visit Website
                </a>
              )}
              {event.contactEmail && (
                <a
                  href={`mailto:${event.contactEmail}`}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border-2 border-primary text-primary font-semibold text-sm hover:bg-primary hover:text-white transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                  Contact
                </a>
              )}
            </div>

            {/* Share */}
            <ShareButtons url={pageUrl} title={event.title} />

            {/* Back link */}
            <div className="mt-6 pt-4 border-t border-border">
              <a href={`/${pathPrefix}/${listingSlug}`} className="text-sm font-semibold text-accent hover:text-accent-hover transition-colors">
                &larr; Back to {listingName}
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Training Plan Banner */}
      <div className="max-w-[900px] mx-auto px-6 pb-16">
        <div className="rounded-2xl bg-gradient-to-br from-primary to-primary-light p-6 md:p-8 text-white flex items-center gap-6">
          <div className="flex-1">
            <p className="text-accent text-xs font-semibold uppercase tracking-wider mb-1">Free Training Plan</p>
            <h3 className="font-[family-name:var(--font-display)] text-xl font-extrabold uppercase tracking-tight mb-2">
              Free 7-Day Training Plan
            </h3>
            <p className="text-white/70 text-sm mb-4">
              Get 5,000+ quality touches per day in less than 10 minutes. No guessing. Just press play.
            </p>
            <a
              href="https://www.anytime-soccer.com/free-soccer-drills-for-kids"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-6 py-3 rounded-xl bg-accent text-white font-semibold text-sm hover:bg-accent-hover transition-colors"
            >
              Start My Free Plan &rarr;
            </a>
          </div>
          <img
            src="https://d2vm0l3c6tu9qp.cloudfront.net/Anytime-soccer-camp.webp"
            alt="Anytime Soccer Training"
            className="hidden sm:block w-32 h-32 md:w-40 md:h-40 rounded-xl object-cover flex-shrink-0"
          />
        </div>
      </div>
    </>
  );
}
