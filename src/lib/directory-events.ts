// Club and team events for the directory pages (/tryouts, /camps, /tournaments, /scrimmages,
// /futsal, /special-events). Read straight from listing_events at request time; nothing is copied
// into the other tables. Ended events are left out; untyped (legacy) events never appear here.
import { getDirectoryListingEvents, type DirectoryEventRow } from "./db";
import { eventTypesFor, type DirectoryKey } from "./event-types";
import { parseDayRange, dayRangeEnded, formatDayRange, todayIso } from "./event-dates";
import type { DirItem } from "@/components/snm/directory-view";
import { getDirectoryListingServices, type DirectoryServiceRow } from "./db";
import { serviceTypesFor, type OfferDirectory } from "./service-types";

const ICONS: Record<DirectoryKey, string> = {
  tryouts: "calendar-check", camps: "tent-tree", tournaments: "trophy", scrimmages: "flag", futsal: "target", "special-events": "calendar",
};

function toItem(e: DirectoryEventRow, dir: DirectoryKey): DirItem | null {
  const start = (e.eventDate || "").trim();
  const range = parseDayRange(e.endDate ? `${start} ${e.endDate}` : start, e.createdAt ? new Date(e.createdAt).getFullYear() : undefined);
  if (dayRangeEnded(range, todayIso())) return null;
  const when = /^\d{4}-\d{2}-\d{2}$/.test(start) ? formatDayRange(range) : start;
  const who = [e.ages, e.gender].filter(Boolean).join(" ");
  const place = [e.city, e.state].filter(Boolean).join(", ");
  const snippet = (e.description || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 30).join(" ");
  return {
    id: `event-${e.id}`,
    href: `/event/${e.slug || e.id}`,
    name: e.title,
    kind: `${e.eventType} · ${e.hostName}`,
    place,
    facts: [[when, e.eventTime].filter(Boolean).join(" · "), who, e.price].filter(Boolean).slice(0, 3),
    snippet,
    image: e.previewImage || null,
    logo: e.logo || null,
    featured: false,
    icon: ICONS[dir],
    text: [e.title, e.hostName, e.eventType, e.city, e.state, e.location, e.ages].filter(Boolean).join(" ").toLowerCase(),
    values: {
      state: e.state, city: e.city, gender: e.gender, past: "current",
      // Camps filter on `type`, special events on `type` too: use the event type there.
      type: e.eventType === "Showcase" ? "College Showcase" : e.eventType,
      age: e.ages,
      region: "US",
    },
  };
}

export async function getDirectoryEventItems(dir: DirectoryKey): Promise<DirItem[]> {
  try {
    const rows = await getDirectoryListingEvents(eventTypesFor(dir));
    return rows.map((r) => toItem(r, dir)).filter((x): x is DirItem => !!x);
  } catch {
    return [];
  }
}

/* Services from club/team profiles for /trainers, /college-recruiting, /photo-video-services and /services. */

const SERVICE_ICONS: Record<OfferDirectory, string> = {
  trainers: "users", "college-recruiting": "graduation-cap", "photo-video-services": "camera", services: "briefcase-business",
  "books-and-authors": "book-open", ebooks: "book-open", "training-apps": "smartphone", shop: "shopping-bag",
};

function serviceItem(s: DirectoryServiceRow, dir: OfferDirectory): DirItem {
  const snippet = (s.description || "").replace(/\s+/g, " ").trim().split(" ").slice(0, 30).join(" ");
  return {
    id: `service-${s.id}`,
    href: `/${s.kind === "product" ? "product" : "service"}/${s.slug}`,
    name: s.title,
    kind: `${s.serviceType} · ${s.hostName}`,
    place: [s.city, s.state].filter(Boolean).join(", "),
    facts: [s.price, s.ages, s.area].filter((x): x is string => !!x).slice(0, 3),
    snippet,
    image: s.image || null,
    logo: s.logo || null,
    featured: false,
    icon: SERVICE_ICONS[dir],
    text: [s.title, s.hostName, s.serviceType, s.city, s.state, s.area, s.description].filter(Boolean).join(" ").toLowerCase(),
    values: { state: s.state, city: s.city, specialty: s.serviceType, category: s.serviceType, region: "US" },
  };
}

export async function getDirectoryServiceItems(dir: OfferDirectory): Promise<DirItem[]> {
  try {
    return (await getDirectoryListingServices(serviceTypesFor(dir))).map((s) => serviceItem(s, dir));
  } catch {
    return [];
  }
}
