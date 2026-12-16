import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getUserPlayerProfiles } from "@/lib/db";

export const dynamic = "force-dynamic";

// The signed-in user's player profiles, offered as "Attach a player profile" on the post form.
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  try {
    return NextResponse.json(await getUserPlayerProfiles(session.user.id));
  } catch {
    return NextResponse.json([], { status: 200 });
  }
}
