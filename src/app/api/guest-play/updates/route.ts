import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";
import { isOwnUploadUrl } from "@/lib/mgp-avatars";
import { LISTING_UPDATE_MAX } from "@/lib/listing-updates";

const sql = neon(process.env.DATABASE_URL!);

/** The listing (with its page path) if the signed-in user owns it or is an admin, else an error response. */
async function ownedListing(kind: unknown, id: unknown) {
  const session = await auth();
  if (!session?.user?.id) return { error: NextResponse.json({ error: "Please sign in." }, { status: 401 }) };
  if ((kind !== "post" && kind !== "opportunity") || typeof id !== "string" || !id) return { error: NextResponse.json({ error: "Invalid request" }, { status: 400 }) };
  const rows = kind === "post"
    ? await sql`SELECT user_id, slug FROM guest_posts WHERE id = ${id} LIMIT 1`
    : await sql`SELECT user_id, slug FROM guest_opportunities WHERE id = ${id} LIMIT 1`;
  const row = rows[0];
  if (!row) return { error: NextResponse.json({ error: "Listing not found." }, { status: 404 }) };
  if (row.user_id !== session.user.id) {
    const me = session.user.email ? await getUserByEmail(session.user.email) : null;
    if (me?.role !== "admin") return { error: NextResponse.json({ error: "Only the person who posted this listing can do that." }, { status: 403 }) };
  }
  const path = kind === "post" ? `/guest-play/posts/${row.slug}` : `/guest-play/${row.slug}`;
  return { userId: session.user.id, kind: kind as "post" | "opportunity", id, path };
}

function revalidate(path: string) {
  for (const p of [path, `/mgp${path}`]) revalidatePath(p);
}

function missingTable(err: unknown) {
  return (err as { code?: string })?.code === "42P01"; // migrations/add_listing_updates.sql has not run yet
}

/** Owner (or admin) adds a post to their listing's "Our Posts". */
export async function POST(req: Request) {
  let body: { kind?: unknown; id?: unknown; body?: unknown; image?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const own = await ownedListing(body.kind, body.id);
  if ("error" in own) return own.error;
  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (!text) return NextResponse.json({ error: "Write something first." }, { status: 400 });
  if (text.length > LISTING_UPDATE_MAX) return NextResponse.json({ error: `Keep it under ${LISTING_UPDATE_MAX} characters.` }, { status: 400 });
  const image = body.image == null || body.image === "" ? null : body.image;
  if (image !== null && !isOwnUploadUrl(image)) return NextResponse.json({ error: "Please upload the photo again." }, { status: 400 });

  try {
    // Rate sanity: at most 10 posts per listing per hour.
    const recent = await sql`SELECT COUNT(*)::int AS n FROM listing_updates
      WHERE listing_kind = ${own.kind} AND listing_id = ${own.id} AND created_at > NOW() - INTERVAL '1 hour'`;
    if ((recent[0]?.n ?? 0) >= 10) return NextResponse.json({ error: "Too many posts. Try again later." }, { status: 429 });
    const id = randomUUID();
    const rows = await sql`INSERT INTO listing_updates (id, listing_kind, listing_id, user_id, body, image)
      VALUES (${id}, ${own.kind}, ${own.id}, ${own.userId}, ${text}, ${image}) RETURNING created_at`;
    revalidate(own.path);
    return NextResponse.json({ update: { id, body: text, image, createdAt: new Date(rows[0].created_at).toISOString() } });
  } catch (err) {
    if (missingTable(err)) return NextResponse.json({ error: "Posts are not switched on yet." }, { status: 503 });
    console.error("listing update save failed", err);
    return NextResponse.json({ error: "Could not save the post." }, { status: 500 });
  }
}

/** Owner (or admin) deletes one of their listing's posts: ?id=<update id>. */
export async function DELETE(req: Request) {
  const updateId = new URL(req.url).searchParams.get("id") || "";
  if (!updateId) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  try {
    const rows = await sql`SELECT listing_kind, listing_id FROM listing_updates WHERE id = ${updateId} LIMIT 1`;
    if (!rows[0]) return NextResponse.json({ error: "Post not found." }, { status: 404 });
    const own = await ownedListing(rows[0].listing_kind, rows[0].listing_id);
    if ("error" in own) return own.error;
    await sql`DELETE FROM listing_updates WHERE id = ${updateId}`;
    revalidate(own.path);
    return NextResponse.json({ success: true });
  } catch (err) {
    if (missingTable(err)) return NextResponse.json({ error: "Post not found." }, { status: 404 });
    console.error("listing update delete failed", err);
    return NextResponse.json({ error: "Could not delete the post." }, { status: 500 });
  }
}
