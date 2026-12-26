import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL!);

export type ListingKind = "post" | "opportunity";
export type ListingUpdate = { id: string; body: string; image: string | null; createdAt: string };

export const LISTING_UPDATE_MAX = 1000;

/** "Our Posts" on a listing page, newest first. [] when the table is not there yet (migrations/add_listing_updates.sql). */
export async function getListingUpdates(kind: ListingKind, listingId: string): Promise<ListingUpdate[]> {
  try {
    const rows = await sql`SELECT id, body, image, created_at FROM listing_updates
      WHERE listing_kind = ${kind} AND listing_id = ${listingId} ORDER BY created_at DESC LIMIT 50`;
    return rows.map((r) => ({ id: r.id, body: r.body, image: r.image || null, createdAt: new Date(r.created_at).toISOString() }));
  } catch {
    return [];
  }
}
