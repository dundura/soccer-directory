// "Our Posts" on a guest play listing page, under Upcoming events (Neil 2026-12-26). Newest first.
import { LinkedText } from "./mgp-ui";
import { DeleteUpdateButton, OurPostsShell } from "./listing-updates-client";
import type { ListingKind, ListingUpdate } from "@/lib/listing-updates";

const fmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });

export function ListingUpdates({ updates, ownerId, kind, id }: { updates: ListingUpdate[]; ownerId: string | null | undefined; kind: ListingKind; id: string }) {
  return (
    <OurPostsShell ownerId={ownerId} hasPosts={updates.length > 0} kind={kind} id={id}>
      {updates.length > 0 && (
        <ul>
          {updates.map((u) => (
            <li key={u.id}>
              <div className="mg-upd-top">
                <time dateTime={u.createdAt}>{fmt.format(new Date(u.createdAt))}</time>
                <DeleteUpdateButton ownerId={ownerId} updateId={u.id} />
              </div>
              <p><LinkedText text={u.body} /></p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {u.image && <img src={u.image} alt="" loading="lazy" decoding="async" />}
            </li>
          ))}
        </ul>
      )}
    </OurPostsShell>
  );
}
