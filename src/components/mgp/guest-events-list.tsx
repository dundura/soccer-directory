// "Upcoming events" on a team/club listing (approved design, Neil 2026-12-26): one row per event,
// red month + big day on the left, then the name and "dates · city, ST". Ended / filled events stay greyed at the bottom.
import type { ReactNode } from "react";
import { OriginalPostLink, metaLine } from "./mgp-ui";
import { displayValue } from "@/lib/listing-text";
import { EventFilledButton } from "./mark-filled";
import { LEGACY_EVENT_ID, eventAgeGender, eventLocation, formatEventDates, type GuestEvent } from "@/lib/guest-events-shared";
import { UpcomingEvents, monthDay } from "./listing-detail";

export function GuestEventsList({ events, openIds, listing, ownerId, requestCounts, follow }: {
  events: GuestEvent[];
  /** Events still taking requests; the rest (ended / filled) are greyed with a disabled button. */
  openIds: string[];
  listing: { city?: string; state?: string; level?: string };
  ownerId: string | null;
  requestCounts: Record<string, number>;
  follow?: ReactNode;
}) {
  void requestCounts; // request counts are not shown (Neil 2026-12-17)
  const rows = events.map((e) => {
    const closed = !openIds.includes(e.id);
    const tags = metaLine([[eventAgeGender(e), e.level || listing.level].filter((x) => displayValue(x)).join(" | "), e.positions && `Positions: ${e.positions}`]);
    return {
      key: e.id,
      id: `event-${e.id}`,
      closed,
      date: monthDay(e.startDate, e.datesText),
      name: e.name || "Guest play",
      meta: metaLine([formatEventDates(e), eventLocation(e, listing, true)]),
      sub: (tags || e.originalPostUrl) ? (
        <>
          {tags && <span className="mg-ev-sub">{tags}</span>}
          {e.originalPostUrl && <span className="mg-ev-sub font-bold"><OriginalPostLink url={e.originalPostUrl} /></span>}
        </>
      ) : undefined,
      action: (
        <>
          {closed ? (
            <button type="button" disabled aria-disabled="true" className="mg-ev-btn mg-ev-off">{e.status === "filled" ? "Filled" : "Event ended"}</button>
          ) : (
            <a href={openIds.length >= 2 ? `#request:${e.id}` : "#request-spot"} className="mg-ev-btn">Request to play</a>
          )}
          {e.id !== LEGACY_EVENT_ID && <EventFilledButton ownerId={ownerId} eventId={e.id} filled={e.status === "filled"} eventName={e.name} />}
        </>
      ),
    };
  });
  return (
    <UpcomingEvents rows={rows}
      footer={follow ? <div id="follow" className="mt-5 scroll-mt-24 [&_button]:w-full sm:[&_button]:w-auto">{follow}</div> : undefined} />
  );
}
