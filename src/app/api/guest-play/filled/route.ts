import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";
import { MigrationPendingError, setListingFilled, type GuestListingKind } from "@/lib/mgp-engagement";

// Owner (or admin) marks a guest-play listing Filled, or reopens it.
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  let body: { kind?: string; id?: string; slug?: string; filled?: boolean };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const kind = body.kind as GuestListingKind;
  if ((kind !== "opportunity" && kind !== "post") || !body.id) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const me = session.user.email ? await getUserByEmail(session.user.email) : null;
  try {
    const ok = await setListingFilled(kind, body.id, session.user.id, me?.role === "admin", body.filled !== false);
    if (!ok) return NextResponse.json({ error: "Only the person who posted this can change it." }, { status: 403 });
  } catch (err) {
    if (err instanceof MigrationPendingError) return NextResponse.json({ error: "Marking listings Filled is not switched on yet." }, { status: 503 });
    console.error("mark filled failed", err);
    return NextResponse.json({ error: "Could not update the listing." }, { status: 500 });
  }
  const path = kind === "post" ? `/guest-play/posts/${body.slug}` : `/guest-play/${body.slug}`;
  for (const p of ["/guest-play", "/mgp", "/mgp/guest-play", path, `/mgp${path}`]) revalidatePath(p);
  return NextResponse.json({ success: true });
}
