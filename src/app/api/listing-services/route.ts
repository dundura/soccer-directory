// Add, edit and delete the services and products a club/team profile offers (owner or admin only).
// body.kind = "service" (default) or "product".
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import {
  getListingServices, getListingServiceBySlug, createListingService, updateListingService, deleteListingService,
  getListingOwnerIdById, getListingSlugById, getUserByEmail, type ListingServiceInput,
} from "@/lib/db";
import { checkOptionalHttpUrl } from "@/lib/safe-url";
import { isOfferType, OFFER_DIRECTORY, type OfferKind } from "@/lib/service-types";

const PROFILE_PATHS: Record<string, string> = { club: "clubs", team: "teams" };
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function canManage(userId: string, email: string | undefined, listingType: string, listingId: string) {
  if ((await getListingOwnerIdById(listingType, listingId)) === userId) return true;
  if (email) return (await getUserByEmail(email))?.role === "admin";
  return false;
}

function clean(b: Record<string, unknown>, kind: OfferKind): { data: ListingServiceInput & { title: string; serviceType: string } } | { error: string } {
  const title = str(b.title, 160);
  if (!title) return { error: `Add a name for the ${kind}.` };
  if (!isOfferType(kind, b.serviceType)) return { error: `Choose a ${kind} type.` };
  const description = str(b.description, 8000);
  const price = str(b.price, 120);
  const area = str(b.area, 200);
  const need: [string, string][] = [[description, "a description"], [price, "a price (or Contact for price)"]];
  if (kind === "service") need.push([area, "where you offer it"]);
  const missing = need.filter(([v]) => !v).map(([, n]) => n);
  if (missing.length) return { error: `Please add ${missing.join(", ")}.` };
  const raw = str(b.bookUrl, 2048);
  const link = checkOptionalHttpUrl(raw && !/^https?:\/\//i.test(raw) ? `https://${raw}` : raw);
  if (!link.ok) return { error: `${kind === "product" ? "Buy" : "Booking"} link must be a valid link (https://...).` };
  return {
    data: {
      title, serviceType: b.serviceType as string, description, price, area,
      ages: str(b.ages, 120), image: str(b.image, 2048), contactEmail: str(b.contactEmail, 254), bookUrl: link.value || "",
    },
  };
}

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const id = p.get("id");
  if (id) return NextResponse.json({ service: await getListingServiceBySlug(id) });
  const listingType = p.get("listingType"), listingId = p.get("listingId");
  if (!listingType || !listingId) return NextResponse.json({ error: "Missing params" }, { status: 400 });
  return NextResponse.json({ services: await getListingServices(listingType, listingId, p.get("kind") === "product" ? "product" : "service") });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { action, listingType, listingId, serviceId } = body as Record<string, string>;
  const kind: OfferKind = body.kind === "product" ? "product" : "service";
  if (!PROFILE_PATHS[listingType] || !listingId) return NextResponse.json({ error: "Services are added from a club or team profile." }, { status: 400 });
  if (!(await canManage(session.user.id, session.user.email ?? undefined, listingType, listingId))) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }
  if (action === "update" || action === "delete") {
    const existing = serviceId ? await getListingServiceBySlug(serviceId) : null;
    if (!existing || existing.listingType !== listingType || String(existing.listingId) !== String(listingId) || existing.kind !== kind) {
      return NextResponse.json({ error: `${kind === "product" ? "Product" : "Service"} not found for this profile` }, { status: 404 });
    }
  }
  const refresh = async (slug?: string) => {
    try {
      const profileSlug = await getListingSlugById(listingType, listingId);
      if (profileSlug) revalidatePath(`/${PROFILE_PATHS[listingType]}/${profileSlug}`);
      for (const dir of new Set(Object.values(OFFER_DIRECTORY))) revalidatePath(`/${dir}`);
      if (slug) revalidatePath(`/${kind}/${slug}`);
    } catch { /* best effort */ }
  };
  try {
    if (action === "create" || action === "update") {
      const c = clean(body, kind);
      if ("error" in c) return NextResponse.json({ error: c.error }, { status: 400 });
      if (action === "create") {
        const made = await createListingService(listingType, listingId, c.data, kind);
        await refresh(made.slug);
        return NextResponse.json(made);
      }
      await updateListingService(serviceId, c.data);
      const s = await getListingServiceBySlug(serviceId);
      await refresh(s?.slug);
      return NextResponse.json({ id: serviceId, slug: s?.slug });
    }
    if (action === "delete") {
      const s = await getListingServiceBySlug(serviceId);
      await deleteListingService(serviceId);
      await refresh(s?.slug);
      return NextResponse.json({ success: true });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("Listing services API error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
