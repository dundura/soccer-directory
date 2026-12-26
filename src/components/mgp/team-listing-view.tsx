// Screen 3 (team listing): used for guest opportunities (/guest-play/[slug]) and
// for "team seeking players" community posts (/guest-play/posts/[slug]).
import { defaultListingImage } from "@/lib/mgp-default-images";
import type { ReactNode } from "react";
import { MgpPage, MgpTitleHero, MgpVideo, OriginalPostLink, PostPhotos } from "./mgp-ui";
import { ListingAbout } from "./listing-detail";
import { displayValue } from "@/lib/listing-text";
import { Suspense } from "react";
import { AlertSignup } from "./alert-signup";
import { ListingLivePanel } from "./share";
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
  /** Hero title (text, or the owner's inline-edit field); a period is added after it. */
  title: ReactNode;
  titleText: string;
  /** Details card icon rows (ListingFacts; approved design, Neil 2026-12-26). */
  facts: ReactNode;
  /** "About <team name>" heading. */
  aboutTitle?: string;
  description?: ReactNode;
  /** The owner's own image: the hero photo. None = the listing's default soccer photo. */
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
  /** "Upcoming events" rows, under About. */
  eventsList?: ReactNode;
  /** Extra sections below the request form. */
  children?: ReactNode;
  trip?: boolean;
  showcase?: boolean;
  /** The team's Soccer Near Me page (Neil 2026-12-17). */
  teamProfile?: { name: string; href: string; logo?: string };
  /** Image above the side card (ListingSideImage; Neil 2026-12-26). */
  sideImage?: ReactNode;
  /** Hero: the location split off the title, shown smaller under the name (Neil 2026-12-26). */
  titleSub?: string;
  /** Hero name text without the location (for the period after it). Defaults to titleText. */
  titleName?: string;
  /** Extra side card lines under the links (owner website edit, public social links). */
  sideExtra?: ReactNode;
  /** "Our Posts" (ListingUpdates), right under Upcoming events (Neil 2026-12-26). */
  updates?: ReactNode;
  /** The owner's saved hero photo position, and who may move it (Neil 2026-12-26). */
  heroPos?: string;
  heroMove?: { ownerId: string | null | undefined; kind: "post" | "opportunity"; id: string };
}) {
  const open = !props.status;
  const hero = <MgpTitleHero title={<>{props.title}{/[.!?)]$/.test((props.titleName ?? props.titleText).trim()) ? "" : <span className="mg-dot">.</span>}</>} sub={props.titleSub} imagePos={props.heroPos} move={props.heroMove} image={props.image || defaultListingImage(props.sharePath, "inner", props.titleText)} pic={props.image || defaultListingImage(props.sharePath, "inner", props.titleText)} />;
  const top = (
    <>
      <MgpBoardLink href="/guest-play?view=teams#listings">‹ All guest opportunities</MgpBoardLink>
      {/* Owner-only buttons are drawn for a navy background. */}
      {props.ownerControls && <div className="mg-owner flex items-start gap-4">{props.ownerControls}</div>}
    </>
  );
  // Right of the content, right under the hero: the 4 lines, then Request to play (Neil 2026-12-26).
  const side = (
    <>
      {(props.status || props.trip || props.showcase) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {props.status && <span className="inline-flex items-center rounded-full bg-[#EAF1F8] px-3 py-1 text-sm font-bold text-primary">{STATUS_LABEL[props.status]}</span>}
          {props.trip && <TripPill />}{props.showcase && <ShowcasePill />}
        </div>
      )}
      {props.facts}
      {open
        ? <a className="mg-btn mg-primary" href="#request-spot">Request to play</a>
        : <button type="button" disabled className="mg-btn bg-gray-300 text-gray-600 cursor-not-allowed">{STATUS_LABEL[props.status!]}</button>}
      {(props.teamProfile || props.originalPostUrl || (props.followerCount || 0) > 0) && (
        <div className="mg-sidelinks">
          {props.teamProfile && <a href={props.teamProfile.href}>{props.teamProfile.name} · Team page ›</a>}
          {props.originalPostUrl && <span><OriginalPostLink url={props.originalPostUrl} by={props.originalPoster} /></span>}
          {(props.followerCount || 0) > 0 && <span className="font-normal text-muted">{props.followerCount === 1 ? "1 family follows this club" : `${props.followerCount} families follow this club`}</span>}
        </div>
      )}
      {props.sideExtra}
      {/* Sponsor line on every listing (Neil 2026-12-20). */}
      <a href="https://www.anytime-soccer.com/?utm_source=myguestplayers&utm_medium=listing&utm_campaign=sponsor" target="_blank" rel="noopener sponsored" className="mg-sponsor">
        Sponsored by <b>Anytime Soccer Training</b>
      </a>
      {/* Alerts sign-up sits under the sponsor line in the side card (Neil 2026-12-26). */}
      <Suspense fallback={null}><AlertSignup defaultKind="both" compact side /></Suspense>
    </>
  );

  return (
    <MgpPage hero={hero} top={top} side={side} sideImage={props.sideImage}>
      {props.description && (
        <ListingAbout title={props.aboutTitle || "About"}>
          {typeof props.description === "string" ? <LinkedText text={props.description} /> : props.description}
        </ListingAbout>
      )}
      {props.eventsList}
      {props.updates}
      <Suspense fallback={null}><ListingLivePanel path={props.sharePath} title={props.titleText} /></Suspense>
      {(props.image || props.photos?.length || props.videoUrl) && (
        <section className="pb-6 space-y-5">
          {/* The hero photo fades into navy, so the owner's own photo also shows in full here. */}
          <PostPhotos photos={props.image ? [props.image, ...(props.photos || [])] : props.photos} alt={props.titleText} />
          <MgpVideo url={props.videoUrl} />
        </section>
      )}

      {open ? (
        <section id="request-spot" className="scroll-mt-24 mt-2 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="mg-disp mb-4">Request to play</h2>
          {props.requestForm}
        </section>
      ) : (
        <ClosedNotice status={props.status!} />
      )}
      {/* No alerts sign-up box on listing pages (Neil 2026-12-26); it stays in the footer. */}
      <AmazonPicksStrip site="mgp" placement="inline" />
      {props.children}
    </MgpPage>
  );
}
