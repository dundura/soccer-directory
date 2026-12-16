// Screen 3 (team listing): used for guest opportunities (/guest-play/[slug]) and
// for "team seeking players" community posts (/guest-play/posts/[slug]).
import type { ReactNode } from "react";
import { MgpBackLink, MgpButton, MgpEyebrow, MgpHero, MgpPage, MgpVideo, OriginalPostLink, PostPhotos } from "./mgp-ui";
import { displayValue } from "@/lib/listing-text";

export const DEFAULT_TEAM_LISTING_IMAGE = "/myguestplayers-assets/placeholders/default-team-listing.jpg";
export const DEFAULT_PLAYER_LISTING_IMAGE = "/myguestplayers-assets/placeholders/default-player-listing.jpg";

export type DetailItem = { label: string; value?: string | null };

/** Details on the left, the listing's image (or the standard image) on the right.
 *  Stacks details first, then the image, on mobile. Empty / "None" values are not shown. */
export function DetailsWithImage({ items, image, fallbackImage, alt, originalPostUrl }: { items: DetailItem[]; image?: string | null; fallbackImage: string; alt: string; originalPostUrl?: string | null }) {
  const shown = items
    .map((i) => ({ label: i.label, value: displayValue(i.value) }))
    .filter((i): i is { label: string; value: string } => !!i.value);
  const src = image || fallbackImage;
  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-6 md:gap-10 pt-2 pb-7 border-b border-gray-200 items-start">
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
            <dd className="mt-1 text-xl sm:text-[23px] font-bold"><OriginalPostLink url={originalPostUrl} /></dd>
          </div>
        )}
      </dl>
      <div className="overflow-hidden rounded-xl bg-gray-100">
        <img src={src} alt={image ? alt : ""} className="w-full aspect-[4/3] object-cover" />
      </div>
    </div>
  );
}

export function TeamListingView(props: {
  eyebrow?: string;
  title: ReactNode;
  titleText: string;
  subtitle: string;
  event?: string;
  dates?: string;
  level?: string;
  positions?: string;
  description?: ReactNode;
  /** The listing's own image; the standard team image is shown when absent. */
  image?: string;
  photos?: string[];
  videoUrl?: string;
  originalPostUrl?: string;
  ownerControls?: ReactNode;
  requestForm: ReactNode;
  /** Extra sections below the request form. */
  children?: ReactNode;
}) {
  const hero = (
    <MgpHero>
      <div className="flex items-start justify-between gap-3">
        <MgpBackLink tone="light" href="/guest-play?view=teams#listings">All guest opportunities</MgpBackLink>
        {props.ownerControls}
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="min-w-0">
          {props.eyebrow && <MgpEyebrow tone="light">{props.eyebrow}</MgpEyebrow>}
          {props.title}
          {props.subtitle && <p className="text-lg sm:text-[21px] text-white/80 mt-1.5">{props.subtitle}</p>}
        </div>
        <div className="shrink-0">
          <MgpButton href="#request-spot">Request to play</MgpButton>
        </div>
      </div>
    </MgpHero>
  );

  return (
    <MgpPage hero={hero}>
      <DetailsWithImage
        items={[
          { label: "Event", value: props.event },
          { label: "Dates", value: props.dates },
          { label: "Playing level", value: props.level },
          { label: "Positions needed", value: props.positions },
        ]}
        image={props.image}
        originalPostUrl={props.originalPostUrl}
        fallbackImage={DEFAULT_TEAM_LISTING_IMAGE}
        alt={props.titleText}
      />

      <section className="py-6 space-y-5">
        {props.description && (
          <div>
            <h2 className="text-2xl sm:text-[27px] font-bold text-primary">About this opportunity</h2>
            <div className="mt-2 text-lg sm:text-[21px] leading-relaxed text-primary whitespace-pre-line">{props.description}</div>
          </div>
        )}
        <PostPhotos photos={props.photos} alt={props.titleText} />
        <MgpVideo url={props.videoUrl} />
      </section>

      <section id="request-spot" className="scroll-mt-24 mt-2 rounded-xl border border-gray-200 p-5 sm:p-7">
        <h2 className="text-2xl font-bold text-primary mb-1">Request to play</h2>
        <p className="text-muted text-[15px] mb-5">The team gets your details and replies by email.</p>
        {props.requestForm}
      </section>
      {props.children}
    </MgpPage>
  );
}
