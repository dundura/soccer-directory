// "Events" list on a team/club listing with two or more open events.
import type { ReactNode } from "react";
import { OriginalPostLink, metaLine } from "./mgp-ui";
import { displayValue } from "@/lib/listing-text";
import { EventFilledButton } from "./mark-filled";
import { LEGACY_EVENT_ID, eventAgeGender, eventLocation, formatEventDates, type GuestEvent } from "@/lib/guest-events-shared";

export function GuestEventsList({ events, openIds, listing, ownerId, requestCounts, follow }: {
  events: GuestEvent[];
  /** Events still taking requests; the rest (ended / filled) are greyed with a disabled button. */
  openIds: string[];
  listing: { city?: string; state?: string; level?: string };
  ownerId: string | null;
  requestCounts: Record<string, number>;
  follow?: ReactNode;
}) {
  return (
    <section id="events" aria-labelledby="events-h" className="scroll-mt-24 pb-7 mb-7 border-b border-gray-200">
      <h2 id="events-h" className="text-2xl sm:text-[27px] font-bold text-primary">Guest Play Events</h2>
      <ul className="mt-4 space-y-3">
        {events.map((e) => {
          const n = requestCounts[e.id] || 0;
          const closed = !openIds.includes(e.id);
          const closedLabel = e.status === "filled" ? "Filled" : "Event ended";
          return (
            <li key={e.id} id={`event-${e.id}`} data-closed={closed || undefined} className={`scroll-mt-24 rounded-xl border p-4 sm:p-5 target:border-accent target:ring-2 target:ring-accent/20 ${closed ? "border-gray-200 bg-gray-50 [&_h3]:text-gray-500 [&_p]:!text-gray-500" : "border-gray-200"}`}>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-lg sm:text-[21px] font-bold leading-snug text-primary">{e.name}</h3>
                  <p className="mt-1 text-[15px] sm:text-[17px] font-semibold text-primary">{metaLine([formatEventDates(e), eventLocation(e, listing)])}</p>
                  <p className="mt-0.5 text-[15px] sm:text-[17px] text-muted">{metaLine([[eventAgeGender(e), e.level || listing.level].filter((x) => displayValue(x)).join(" | "), e.positions && `Positions: ${e.positions}`])}</p>
                  {n > 0 && <p className="mt-1 text-[14px] text-muted">{n === 1 ? "1 player has requested to play" : `${n} players have requested to play`}</p>}
                  {e.originalPostUrl && <p className="mt-1.5 text-[15px] font-bold"><OriginalPostLink url={e.originalPostUrl} /></p>}
                </div>
                <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0">
                  {closed ? (
                    <button type="button" disabled aria-disabled="true" className="rounded-lg bg-gray-300 px-4 py-2 text-[15px] font-bold text-gray-600 cursor-not-allowed whitespace-nowrap">{closedLabel}</button>
                  ) : (
                    <a href={openIds.length >= 2 ? `#request:${e.id}` : "#request-spot"} className="rounded-lg bg-accent px-4 py-2 text-[15px] font-bold text-white hover:bg-accent-hover whitespace-nowrap">Request to play</a>
                  )}
                  {e.id !== LEGACY_EVENT_ID && <EventFilledButton ownerId={ownerId} eventId={e.id} filled={e.status === "filled"} eventName={e.name} />}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {follow && <div id="follow" className="mt-5 scroll-mt-24 [&_button]:w-full sm:[&_button]:w-auto">{follow}</div>}
    </section>
  );
}
