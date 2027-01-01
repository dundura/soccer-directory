import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getListingOwnerIdById, getUserByEmail } from "@/lib/db";

// Server-side check behind the club and team owner tools (Edit profile, Add event, Create post,
// Photos & video). Same rule as the write APIs: the listing's owner or an admin.
// The profile pages are cached for everyone, so the browser asks here instead of trusting
// the owner id baked into the page.
export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set(["club", "team", "service"]);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "";
  const id = searchParams.get("id") || "";
  const headers = { "Cache-Control": "private, no-store" };
  if (!ALLOWED_TYPES.has(type) || !id) return NextResponse.json({ canManage: false }, { status: 400, headers });

  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ canManage: false }, { headers });

  try {
    const ownerId = await getListingOwnerIdById(type, id);
    if (ownerId && ownerId === session.user.id) return NextResponse.json({ canManage: true }, { headers });
    if (session.user.email) {
      const user = await getUserByEmail(session.user.email);
      if (user?.role === "admin") return NextResponse.json({ canManage: true }, { headers });
    }
  } catch {
    /* fall through: no tools */
  }
  return NextResponse.json({ canManage: false }, { headers });
}
