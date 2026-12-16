// Screen 3 (team listing): used for guest opportunities (/guest-play/[slug]) and
// for "team seeking players" community posts (/guest-play/posts/[slug]).
import type { ReactNode } from "react";
import { MgpBackLink, MgpButton, MgpEyebrow, OriginalPostLink, PostPhotos } from "./mgp-ui";
import { VideoEmbed } from "@/components/profile-ui";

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
  photos?: string[];
  videoUrl?: string;
  originalPostUrl?: string;
  ownerControls?: ReactNode;
  requestForm: ReactNode;
}) {
  const stats = [
    { label: "Event", value: props.event },
    { label: "Dates", value: props.dates },
    { label: "Playing level", value: props.level },
  ].filter((s) => s.value && s.value.trim());

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <MgpBackLink href="/guest-play?view=teams#listings">All guest opportunities</MgpBackLink>
        {props.ownerControls}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5 pb-7 border-b border-gray-200">
        <div className="min-w-0">
          {props.eyebrow && <MgpEyebrow>{props.eyebrow}</MgpEyebrow>}
          {props.title}
          <p className="text-lg sm:text-[21px] text-primary mt-1.5">{props.subtitle}</p>
          <p className="flex items-center gap-2.5 mt-2 text-[17px] font-bold text-primary">
            <span aria-hidden="true" className="inline-block w-3.5 h-3.5 rounded-full bg-primary" /> Guest players needed
          </p>
        </div>
        <div className="shrink-0">
          <MgpButton href="#request-spot">Request to play</MgpButton>
        </div>
      </div>

      {stats.length > 0 && (
        <dl className="grid grid-cols-1 sm:grid-cols-3 border-b border-gray-200 py-6 gap-y-4">
          {stats.map((s, i) => (
            <div key={s.label} className={`sm:px-8 ${i === 0 ? "sm:pl-0" : "sm:border-l sm:border-gray-200"}`}>
              <dt className="text-[17px] text-muted">{s.label}</dt>
              <dd className="mt-1 text-xl sm:text-[23px] font-bold text-primary">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {props.positions && props.positions.trim() && (
        <section className="py-6 border-b border-gray-200">
          <h2 className="text-2xl sm:text-[27px] font-bold text-primary">Positions needed</h2>
          <p className="mt-2 text-lg sm:text-[21px] text-primary">{props.positions}</p>
        </section>
      )}

      <section className="py-6 space-y-5">
        {props.description && (
          <div>
            <h2 className="text-2xl sm:text-[27px] font-bold text-primary">About this opportunity</h2>
            <div className="mt-2 text-lg sm:text-[21px] leading-relaxed text-primary whitespace-pre-line">{props.description}</div>
          </div>
        )}
        <PostPhotos photos={props.photos} alt={props.titleText} />
        {props.videoUrl && <VideoEmbed url={props.videoUrl} />}
        <OriginalPostLink url={props.originalPostUrl} />
      </section>

      <section id="request-spot" className="scroll-mt-24 mt-2 rounded-xl border border-gray-200 p-5 sm:p-7">
        <h2 className="text-2xl font-bold text-primary mb-1">Request to play</h2>
        <p className="text-muted text-[15px] mb-5">A parent or guardian fills this in. The team gets your details and replies by email.</p>
        {props.requestForm}
      </section>
    </>
  );
}
