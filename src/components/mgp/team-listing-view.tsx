// Screen 3 (team listing): used for guest opportunities (/guest-play/[slug]) and
// for "team seeking players" community posts (/guest-play/posts/[slug]).
import { defaultListingImage } from "@/lib/mgp-default-images";
import type { ReactNode } from "react";
import { MgpBackLink, MgpButton, MgpEyebrow, MgpHero, MgpPage, MgpVideo, OriginalPostLink, PostPhotos } from "./mgp-ui";
import { displayValue } from "@/lib/listing-text";
import { Suspense } from "react";
import { ListingLivePanel } from "./share";
import { AlertSignup } from "./alert-signup";
import { TripPill, ShowcasePill, LinkedText, WebsiteLink } from "./mgp-ui";
import { MgpBoardLink } from "./mgp-host";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export type ListingStatus = "filled" | "ended" | undefined;

const STATUS_LABEL = { filled: "Filled", ended: "This opportunity has ended" } as const;

export function StatusPill({ status }: { status: "filled" | "ended" }) {
  return (
    <p className="mb-2 inline-flex items-center rounded-full bg-white px-3 py-1 text-sm font-bold text-primary">{STATUS_LABEL[status]}</p>
  );
}

export function ClosedNotice({ status }: { status: "filled" | "ended" }) {
  return (
    <section className="mt-2 rounded-xl border border-gray-200 bg-[#F5F6F8] p-5 sm:p-7">
      <h2 className="text-xl font-bold text-primary">{STATUS_LABEL[status]}</h2>
      <p className="mt-1 text-[16px] text-primary">
        {status === "filled" ? "The poster has filled this spot, so it's no longer taking requests." : "The dates for this listing have passed, so it's no longer taking requests."}{" "}
        <MgpBoardLink href="/guest-play#listings" className="font-bold text-accent hover:underline">See current listings</MgpBoardLink>
      </p>
    </section>
  );
}

/** Real numbers only; nothing is shown when the count is 0. */
export function HeroFacts({ requestCount, addedByAdmin, followerCount }: { requestCount?: number; addedByAdmin?: boolean; followerCount?: number }) {
  void requestCount; // request counts are not shown (Neil 2026-12-17)
  const f = followerCount || 0;
  if (!f) return null; // no "Added by MyGuestPlayers" line (Neil 2026-12-17)
  return (
    <div className="mt-2 space-y-0.5 text-[15px] text-white/80">
      {f > 0 && <p>{f === 1 ? "1 family follows this club" : `${f} families follow this club`}</p>}
    </div>
  );
}

export const DEFAULT_TEAM_LISTING_IMAGE = "/myguestplayers-assets/placeholders/default-team-listing.jpg";
export const DEFAULT_PLAYER_LISTING_IMAGE = "/myguestplayers-assets/placeholders/default-player-listing.jpg";

export type DetailItem = { label: string; value?: string | null };

/** Details on the left, the listing's image (or the standard image) on the right.
 *  Stacks details first, then the image, on mobile. Empty / "None" values are not shown. */
/** action: shown under the details (player posts put Contact here). */
export function DetailsWithImage({ items, image, fallbackImage, alt, originalPostUrl, originalPoster, websiteUrl, action, avatar = false }: { items: DetailItem[]; image?: string | null; fallbackImage: string; alt: string; originalPostUrl?: string | null; originalPoster?: string | null; websiteUrl?: string | null; action?: ReactNode; avatar?: boolean }) {
  const shown = items
    .map((i) => ({ label: i.label, value: displayValue(i.value) }))
    .filter((i): i is { label: string; value: string } => !!i.value);
  const src = image || fallbackImage;
  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-6 md:gap-10 pt-2 pb-7 border-b border-gray-200 items-start">
      <div>
      <dl className="divide-y divide-gray-200 md:border-t-0">
        {shown.map((s) => (
          <div key={s.label} className="py-3.5 first:pt-0 last:pb-0">
            <dt className="text-[17px] text-muted">{s.label}</dt>
            <dd className="mt-1 text-xl sm:text-[23px] font-bold text-primary break-words">{s.value}</dd>
          </div>
        ))}
        {originalPostUrl && (
          <div className="py-3.5 first:pt-0 last:pb-0">
            <dt className="text-[17px] text-muted">Original post</dt>
            <dd className="mt-1 text-xl sm:text-[23px] font-bold"><OriginalPostLink url={originalPostUrl} by={originalPoster} /></dd>
          </div>
        )}
        {websiteUrl && (
          <div className="py-3.5 first:pt-0 last:pb-0">
            <dt className="text-[17px] text-muted">Website</dt>
            <dd className="mt-1 text-xl sm:text-[23px] font-bold"><WebsiteLink url={websiteUrl} /></dd>
          </div>
        )}
      </dl>
      {action && <div className="mt-5">{action}</div>}
      </div>
      <div className="overflow-hidden rounded-xl bg-gray-100">
        {/* Player avatar: whole silhouette on its own light-blue background, head never cropped. */}
        <img src={src} alt={image ? alt : ""} className={`w-full aspect-[4/3] ${avatar ? "object-contain bg-[#edf7ff]" : "object-cover"}`} />
      </div>
    </div>
  );
}

/** One details entry for age group and level: "Age | Level" = "U11 Girls | Club Travel", or just the one given. */
export function ageLevelItem(age?: string | null, level?: string | null): DetailItem {
  const a = displayValue(age), l = displayValue(level);
  if (a && l) return { label: "Age | Level", value: `${a} | ${l}` };
  return a ? { label: "Age", value: a } : { label: "Level", value: l };
}

/** Listing details, full width (the image is in About). Compact row for listings with several events. */
export function DetailsGrid({ items, originalPostUrl, originalPoster, websiteUrl, compact }: { items: DetailItem[]; originalPostUrl?: string | null; originalPoster?: string | null; websiteUrl?: string | null; compact?: boolean }) {
  const shown = items
    .map((i) => ({ label: i.label, value: displayValue(i.value) }))
    .filter((i): i is { label: string; value: string } => !!i.value);
  if (!shown.length && !originalPostUrl && !websiteUrl) return null;
  const dt = compact ? "text-[14px] text-muted" : "text-[17px] text-muted";
  const dd = compact ? "mt-0.5 text-[17px] sm:text-[19px] font-bold text-primary break-words" : "mt-1 text-xl sm:text-[23px] font-bold text-primary break-words";
  return (
    <dl className={`grid grid-cols-1 sm:grid-cols-2 ${compact ? "lg:grid-cols-4 gap-y-3" : "lg:grid-cols-3 gap-y-5"} gap-x-8 pt-2 pb-7 border-b border-gray-200`}>
      {shown.map((s) => (
        <div key={s.label}>
          <dt className={dt}>{s.label}</dt>
          <dd className={dd}>{s.value}</dd>
        </div>
      ))}
      {originalPostUrl && (
        <div>
          <dt className={dt}>Original post</dt>
          <dd className={dd.replace("text-primary", "")}><OriginalPostLink url={originalPostUrl} by={originalPoster} /></dd>
        </div>
      )}
      {websiteUrl && (
        <div>
          <dt className={dt}>Website</dt>
          <dd className={dd.replace("text-primary", "")}><WebsiteLink url={websiteUrl} /></dd>
        </div>
      )}
    </dl>
  );
}

export function TeamListingView(props: {
  eyebrow?: string;
  title: ReactNode;
  titleText: string;
  subtitle: string;
  event?: string;
  dates?: string;
  /** City, state: shown in the details column (the navy card has only the event and team name). */
  location?: string;
  /** Age group + gender, e.g. "U11 Girls" (shown under Dates; the navy card shows only the location). */
  ageGroup?: string;
  level?: string;
  positions?: string;
  description?: ReactNode;
  /** The owner's own image, shown in the navy card; nothing is shown when absent. */
  image?: string;
  photos?: string[];
  videoUrl?: string;
  originalPostUrl?: string;
  originalPoster?: string;
  websiteUrl?: string;
  ownerControls?: ReactNode;
  requestForm: ReactNode;
  /** Path of this page, for sharing. */
  sharePath: string;
  /** "filled" / "ended": the listing is closed; no request form. */
  status?: ListingStatus;
  /** Number of Request to play messages sent (hidden when 0). */
  requestCount?: number;
  addedByAdmin?: boolean;
  /** Followers of this team/club (hidden when 0). */
  followerCount?: number;
  /** Events list (listings with two or more open events), shown under the details. */
  eventsList?: ReactNode;
  /** Extra sections below the request form. */
  children?: ReactNode;
  trip?: boolean;
  showcase?: boolean;
  /** The team's Soccer Near Me page (Neil 2026-12-17). */
  teamProfile?: { name: string; href: string; logo?: string };
}) {
  const open = !props.status;
  const hero = (
    <MgpHero>
      <div className="flex items-start justify-between gap-3">
        <MgpBackLink tone="light" href="/guest-play?view=teams#listings">All guest opportunities</MgpBackLink>
        <div className="flex items-start gap-4">
          {props.ownerControls}
        </div>
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="min-w-0">
          {props.eyebrow && <MgpEyebrow tone="light">{props.eyebrow}</MgpEyebrow>}
          {props.status && <StatusPill status={props.status} />}
          {(props.trip || props.showcase) && <div className="flex flex-wrap gap-1.5">{props.trip && <TripPill tone="light" />}{props.showcase && <ShowcasePill tone="light" />}</div>}
          {props.title}
          {props.subtitle && <p className="text-lg sm:text-[21px] text-white/80 mt-1.5">{props.subtitle}</p>}
          {props.teamProfile && (
            <a href={props.teamProfile.href} className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-[15px] font-semibold text-white hover:bg-white/20">
              {props.teamProfile.logo ? <img src={props.teamProfile.logo} alt="" className="h-7 w-7 rounded-full object-cover" /> : <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-[13px] font-bold">{props.teamProfile.name.slice(0, 1)}</span>}
              {props.teamProfile.name} · View team page ›
            </a>
          )}
          <HeroFacts requestCount={props.requestCount} addedByAdmin={props.addedByAdmin} followerCount={props.followerCount} />
        </div>
        {/* Right: the owner's image (optional; no default artwork here). Listings with a
            Guest Play Events list have Request to play on each event card; community team
            posts (no events list) keep the button here. */}
        {/* The image sits under the banner, next to the details (Neil 2026-12-17). */}
        <div className="shrink-0 grid w-full sm:w-[260px] gap-3">
          {open && !props.eventsList && <div className="[&_a]:!w-full"><MgpButton href="#request-spot">Request to play</MgpButton></div>}
          {/* Sponsor line on every listing, under Request to play (Neil 2026-12-20). */}
          <a href="https://www.anytime-soccer.com/?utm_source=myguestplayers&utm_medium=listing&utm_campaign=sponsor" target="_blank" rel="noopener sponsored" className="text-center text-[13px] text-white/75 hover:text-white">
            Sponsored by <span className="font-semibold text-white underline underline-offset-2">Anytime Soccer Training</span>
          </a>
        </div>
      </div>
    </MgpHero>
  );

  return (
    <MgpPage hero={hero}>
      <Suspense fallback={null}><ListingLivePanel path={props.sharePath} title={props.titleText} /></Suspense>
      {/* Guest Play Events first, right under the navy card. */}
      {props.eventsList}
      {/* No picture of their own: a default soccer photo (MyGuestPlayers-Inner-Images, Neil 2026-12-20),
          the same one as the listing's thumbnail. Listings with an events list keep the compact grid. */}
      {props.image || !props.eventsList ? (
        <DetailsWithImage
          items={[
            { label: "Dates", value: props.dates },
            { label: "Location", value: props.location },
            ageLevelItem(props.ageGroup, props.level),
            { label: "Positions needed", value: props.positions },
          ]}
          image={props.image}
          fallbackImage={props.image || defaultListingImage(props.sharePath, "inner")}
          alt={props.titleText}
          originalPostUrl={props.originalPostUrl}
          originalPoster={props.originalPoster}
          websiteUrl={props.websiteUrl}
        />
      ) : (
      <DetailsGrid
        compact={!!props.eventsList && !props.dates}
        items={[
          { label: "Dates", value: props.dates },
          { label: "Location", value: props.location },
          ageLevelItem(props.ageGroup, props.level),
          { label: "Positions needed", value: props.positions },
        ]}
        originalPostUrl={props.originalPostUrl}
        originalPoster={props.originalPoster}
          websiteUrl={props.websiteUrl}
      />
      )}

      <section className="py-6 space-y-5">
        {props.description && (
          <div>
            <h2 className="text-2xl sm:text-[27px] font-bold text-primary">About this opportunity</h2>
            <div className="mt-2 text-lg sm:text-[21px] leading-relaxed text-primary whitespace-pre-line">{typeof props.description === "string" ? <LinkedText text={props.description} /> : props.description}</div>
          </div>
        )}
        <PostPhotos photos={props.photos} alt={props.titleText} />
        <MgpVideo url={props.videoUrl} />
      </section>

      {open ? (
        <section id="request-spot" className="scroll-mt-24 mt-2 border-t border-gray-200 pt-6">
          <h2 className="text-2xl font-bold text-primary mb-1">Request to play</h2>
          <p className="text-muted text-[15px] mb-5">The team gets your details and replies by email.</p>
          {props.requestForm}
        </section>
      ) : (
        <ClosedNotice status={props.status!} />
      )}
      <div className="mt-8">
        <Suspense fallback={null}><AlertSignup defaultKind="team" compact /></Suspense>
      </div>
      <AmazonPicksStrip site="mgp" placement="inline" />
      {props.children}
    </MgpPage>
  );
}
