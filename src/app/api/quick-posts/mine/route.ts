import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getMyQuickPosts } from "@/lib/mgp-quick-posts";

// The signed-in user's Quick Posts, including filled and expired ones.
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ posts: [] });
  return NextResponse.json({ posts: await getMyQuickPosts(session.user.id) });
}
