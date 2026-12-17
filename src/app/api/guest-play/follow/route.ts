import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { MigrationPendingError } from "@/lib/mgp-engagement";
import { followListing, followedListingIds, getFollowerCount, unfollowListing } from "@/lib/mgp-follows";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const OFF = "Following is not switched on yet. Please try again soon.";

// Which of these listings does the signed-in user follow? ?ids=a,b,c
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 200);
  const session = await auth().catch(() => null);
  if (!session?.user?.id || !session.user.email) return NextResponse.json({ signedIn: false, following: [] });
  return NextResponse.json({ signedIn: true, following: await followedListingIds(session.user.id, session.user.email, ids) });
}

// Follow a team/club listing ("Notify me of future events").
// Signed in: one click, confirmed now. Signed out: email + double opt-in.
export async function POST(req: Request) {
  let raw: Record<string, unknown>;
  try { raw = await req.json(); } catch { return bad("Invalid request"); }
  if (raw.website) return NextResponse.json({ success: true, confirmed: false }); // honeypot
  const listingId = typeof raw.listingId === "string" ? raw.listingId : "";
  if (!listingId) return bad("Invalid request");
  const session = await auth().catch(() => null);
  const userId = session?.user?.id || null;
  const email = userId && session?.user?.email ? session.user.email : typeof raw.email === "string" ? raw.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return bad("Please enter a valid email address.");
  try {
    const r = await followListing(listingId, email, userId);
    if (!r) return bad("Listing not found.", 404);
    return NextResponse.json({ success: true, confirmed: r.confirmed, count: await getFollowerCount(listingId) });
  } catch (err) {
    if (err instanceof MigrationPendingError) return bad(OFF, 503);
    console.error("follow failed", err);
    return bad("Could not save that. Please try again.", 500);
  }
}

export async function DELETE(req: Request) {
  const session = await auth().catch(() => null);
  if (!session?.user?.id || !session.user.email) return bad("Please sign in.", 401);
  let raw: Record<string, unknown>;
  try { raw = await req.json(); } catch { return bad("Invalid request"); }
  const listingId = typeof raw.listingId === "string" ? raw.listingId : "";
  if (!listingId) return bad("Invalid request");
  try {
    await unfollowListing(listingId, session.user.id, session.user.email);
  } catch (err) {
    if (err instanceof MigrationPendingError) return bad(OFF, 503);
    throw err;
  }
  return NextResponse.json({ success: true, count: await getFollowerCount(listingId) });
}
