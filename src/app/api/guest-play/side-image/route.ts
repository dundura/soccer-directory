import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";
import { isOwnUploadUrl } from "@/lib/mgp-avatars";

const sql = neon(process.env.DATABASE_URL!);

/** Owner (or admin) sets or removes the image above a listing's details side card (Neil 2026-12-26).
 *  url must be one of our own uploads (/api/upload); null removes it (the branded tile shows). */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  let body: { kind?: string; id?: string; url?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const kind = body.kind;
  const id = typeof body.id === "string" ? body.id : "";
  if ((kind !== "post" && kind !== "opportunity") || !id) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (body.url !== null && !isOwnUploadUrl(body.url)) return NextResponse.json({ error: "Please upload the photo again." }, { status: 400 });
  const url = body.url as string | null;

  const rows = kind === "post"
    ? await sql`SELECT user_id, slug FROM guest_posts WHERE id = ${id} LIMIT 1`
    : await sql`SELECT user_id, slug FROM guest_opportunities WHERE id = ${id} LIMIT 1`;
  const row = rows[0];
  if (!row) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  if (row.user_id !== session.user.id) {
    const me = session.user.email ? await getUserByEmail(session.user.email) : null;
    if (me?.role !== "admin") return NextResponse.json({ error: "Only the person who posted this can change it." }, { status: 403 });
  }

  try {
    if (kind === "post") await sql`UPDATE guest_posts SET side_image = ${url}, updated_at = NOW() WHERE id = ${id}`;
    else await sql`UPDATE guest_opportunities SET side_image = ${url}, updated_at = NOW() WHERE id = ${id}`;
  } catch (err) {
    // 42703 = column missing: migrations/add_listing_side_image.sql has not run yet.
    if ((err as { code?: string })?.code === "42703") return NextResponse.json({ error: "Side photos are not switched on yet." }, { status: 503 });
    console.error("side image save failed", err);
    return NextResponse.json({ error: "Could not save the photo." }, { status: 500 });
  }

  const path = kind === "post" ? `/guest-play/posts/${row.slug}` : `/guest-play/${row.slug}`;
  for (const p of [path, `/mgp${path}`]) revalidatePath(p);
  return NextResponse.json({ success: true });
}
