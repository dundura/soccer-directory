import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import {
  getListingEvents,
  getListingEventById,
  createListingEvent,
  updateListingEvent,
  deleteListingEvent,
  getListingOwnerIdById,
  getListingSlugById,
  getUserByEmail,
  type ListingEventInput,
} from "@/lib/db";
import { checkOptionalHttpUrl } from "@/lib/safe-url";
import { isEventType, EVENT_DIRECTORY } from "@/lib/event-types";

async function isOwnerOrAdmin(userId: string, email: string | undefined, listingType: string, listingId: string): Promise<boolean> {
  const ownerId = await getListingOwnerIdById(listingType, listingId);
  if (ownerId === userId) return true;
  if (email) {
    const user = await getUserByEmail(email);
    if (user?.role === "admin") return true;
  }
  return false;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);

/** Validates the event fields. Returns the cleaned input or an error message. */
function clean(body: Record<string, unknown>, listingType: string): { data: ListingEventInput } | { error: string } {
  const data: ListingEventInput = {
    title: str(body.title, 160),
    slug: str(body.slug, 120),
    description: str(body.description, 8000),
    previewImage: str(body.previewImage, 2048),
    eventDate: str(body.eventDate, 60),
    eventTime: str(body.eventTime, 60),
    address: str(body.address, 300),
    location: str(body.location, 300),
    contactEmail: str(body.contactEmail, 254),
    price: str(body.price, 120),
    ages: str(body.ages, 120),
    gender: str(body.gender, 40),
    endDate: str(body.endDate, 10),
  };
  // Event type: clubs and teams pick from the fixed list (it decides the directory page).
  if (body.eventType !== undefined && body.eventType !== null && body.eventType !== "") {
    if (!isEventType(body.eventType)) return { error: "Choose an event type from the list." };
    data.eventType = body.eventType;
  } else if (body.eventType === "" || body.eventType === null) {
    data.eventType = "";
  }
  if ((listingType === "club" || listingType === "team") && body.requireType === true && !data.eventType) {
    return { error: "Choose an event type." };
  }
  // Dates: the form sends days (YYYY-MM-DD); the end day is optional and inclusive.
  if (data.endDate) {
    if (!DAY.test(data.endDate)) return { error: "End date must be a date." };
    if (data.eventDate && DAY.test(data.eventDate) && data.endDate < data.eventDate) return { error: "The end date can't be before the start date." };
    if (!data.eventDate) return { error: "Add a start date before the end date." };
  } else if (body.endDate === "") data.endDate = "";
  // Links must be real http(s) URLs.
  for (const key of ["website", "registerUrl"] as const) {
    const raw = body[key];
    if (raw === undefined) continue;
    const check = checkOptionalHttpUrl(typeof raw === "string" && raw.trim() && !/^https?:\/\//i.test(raw.trim()) ? `https://${raw.trim()}` : raw);
    if (!check.ok) return { error: key === "website" ? "Website must be a valid link." : "Registration link must be a valid link (https://...)." };
    data[key] = check.value || "";
  }
  return { data };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const listingType = searchParams.get("listingType");
  const listingId = searchParams.get("listingId");
  if (!listingType || !listingId) return NextResponse.json({ error: "Missing params" }, { status: 400 });
  const events = await getListingEvents(listingType, listingId);
  return NextResponse.json({ events });
}

const DIR_PATHS: Record<string, string> = { club: "clubs", team: "teams" };

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = await req.json();
  const { action, listingType, listingId, eventId } = body;

  if (!listingType || !listingId) return NextResponse.json({ error: "Missing listingType/listingId" }, { status: 400 });

  const allowed = await isOwnerOrAdmin(session.user.id, session.user.email ?? undefined, listingType, listingId);
  if (!allowed) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

  // Update and delete must target an event of this same listing (ownership was checked on the listing).
  if ((action === "update" || action === "delete") && eventId) {
    const existing = await getListingEventById(String(eventId));
    if (!existing || existing.listingType !== listingType || String(existing.listingId) !== String(listingId)) {
      return NextResponse.json({ error: "Event not found for this listing" }, { status: 404 });
    }
  }

  const refresh = async () => {
    try {
      const slug = DIR_PATHS[listingType] ? await getListingSlugById(listingType, listingId) : null;
      if (slug) revalidatePath(`/${DIR_PATHS[listingType]}/${slug}`);
      for (const dir of new Set(Object.values(EVENT_DIRECTORY))) revalidatePath(`/${dir}`);
    } catch { /* cache refresh is best effort */ }
  };

  try {
    if (action === "create") {
      const c = clean(body, listingType);
      if ("error" in c) return NextResponse.json({ error: c.error }, { status: 400 });
      if (!c.data.title) return NextResponse.json({ error: "Title required" }, { status: 400 });
      if (c.data.eventType) {
        const need: [unknown, string][] = [[c.data.description, "description"], [c.data.eventDate, "start date"], [c.data.ages, "ages"], [c.data.gender, "gender"], [c.data.price, "price"], [c.data.location, "location"]];
        const missing = need.filter(([v]) => !String(v ?? "").trim()).map(([, n]) => n);
        if (missing.length) return NextResponse.json({ error: `Please add: ${missing.join(", ")}.` }, { status: 400 });
      }
      const id = await createListingEvent(listingType, listingId, { ...c.data, title: c.data.title });
      await refresh();
      return NextResponse.json({ id });
    }

    if (action === "update") {
      if (!eventId) return NextResponse.json({ error: "Missing eventId" }, { status: 400 });
      const c = clean(body, listingType);
      if ("error" in c) return NextResponse.json({ error: c.error }, { status: 400 });
      await updateListingEvent(eventId, c.data);
      await refresh();
      return NextResponse.json({ success: true });
    }

    if (action === "delete") {
      if (!eventId) return NextResponse.json({ error: "Missing eventId" }, { status: 400 });
      await deleteListingEvent(eventId);
      await refresh();
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("Listing events API error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
