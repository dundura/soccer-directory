import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";
import { heroPosOrUndefined } from "@/lib/hero-pos";

const sql = neon(process.env.DATABASE_URL!);

/** Owner (or admin) moves the hero photo to fit (Neil 2026-12-26). pos = "X% Y%"; null = back to the default. */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  let body: { kind?: string; id?: unknown; pos?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const kind = body.kind;
  const id = typeof body.id === "string" ? body.id : "";
  if ((kind !== "post" && kind !== "opportunity") || !id) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const pos = body.pos === null ? null : heroPosOrUndefined(body.pos);
  if (pos === undefined) return NextResponse.json({ error: "Invalid position" }, { status: 400 });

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
    if (kind === "post") await sql`UPDATE guest_posts SET hero_pos = ${pos}, updated_at = NOW() WHERE id = ${id}`;
    else await sql`UPDATE guest_opportunities SET hero_pos = ${pos}, updated_at = NOW() WHERE id = ${id}`;
  } catch (err) {
    // 42703 = column missing: migrations/add_listing_updates.sql has not run yet.
    if ((err as { code?: string })?.code === "42703") return NextResponse.json({ error: "Moving the photo is not switched on yet." }, { status: 503 });
    console.error("hero pos save failed", err);
    return NextResponse.json({ error: "Could not save the photo position." }, { status: 500 });
  }

  const path = kind === "post" ? `/guest-play/posts/${row.slug}` : `/guest-play/${row.slug}`;
  for (const p of [path, `/mgp${path}`]) revalidatePath(p);
  return NextResponse.json({ success: true });
}
