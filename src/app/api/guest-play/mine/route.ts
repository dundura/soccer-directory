import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getMyGuestPlayItems } from "@/lib/mgp-engagement";

// The signed-in user's guest-play listings and posts (dashboard "Mark filled" panel).
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  return NextResponse.json(await getMyGuestPlayItems(session.user.id));
}
