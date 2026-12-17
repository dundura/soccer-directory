import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";
import { MigrationPendingError } from "@/lib/mgp-engagement";
import { revalidateListing, setEventFilled } from "@/lib/guest-events";

// Owner (or admin) marks one event of a listing Filled, or reopens it.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  let body: { filled?: boolean };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request" }, { status: 400 }); }
  const me = session.user.email ? await getUserByEmail(session.user.email) : null;
  try {
    const slug = await setEventFilled(id, session.user.id, me?.role === "admin", body.filled !== false);
    if (!slug) return NextResponse.json({ error: "Only the person who posted this can change it." }, { status: 403 });
    revalidateListing(slug);
  } catch (err) {
    if (err instanceof MigrationPendingError) return NextResponse.json({ error: "Events are not switched on yet." }, { status: 503 });
    console.error("event filled failed", err);
    return NextResponse.json({ error: "Could not update the event." }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
