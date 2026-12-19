// Event types a club or team profile can create, and the directory page each one appears on.
// Safe on client and server. Legacy events with no type stay on their profile only.

export const EVENT_TYPES = [
  "Tryout", "Camp", "Open practice", "Clinic", "ID camp", "Showcase", "Tournament", "Scrimmage", "Futsal", "Other",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export type DirectoryKey = "tryouts" | "camps" | "tournaments" | "scrimmages" | "futsal" | "special-events";

export const EVENT_DIRECTORY: Record<EventType, DirectoryKey> = {
  Tryout: "tryouts",
  Camp: "camps",
  "ID camp": "camps",
  Tournament: "tournaments",
  Scrimmage: "scrimmages",
  Futsal: "futsal",
  "Open practice": "special-events",
  Clinic: "special-events",
  Showcase: "camps", // listed under College Showcases (/camps?type=College+Showcase)
  Other: "special-events",
};

export function isEventType(v: unknown): v is EventType {
  return typeof v === "string" && (EVENT_TYPES as readonly string[]).includes(v);
}

/** Event types listed on a directory page. */
export function eventTypesFor(dir: DirectoryKey): EventType[] {
  return EVENT_TYPES.filter((t) => EVENT_DIRECTORY[t] === dir);
}
