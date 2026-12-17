import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";
import { MigrationPendingError } from "@/lib/mgp-engagement";
import { QuickPostLinksPendingError } from "@/lib/mgp-quick-posts";
import { alertSubscribersAboutListing } from "@/lib/mgp-alerts";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { createQuickPost, validateQuickPost, revalidateQuickPosts } from "@/lib/mgp-quick-posts";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Publish a Quick Post (signed-in users). Admins may add one on someone's behalf.
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return bad("Please sign in to post.", 401);
  let raw: Record<string, unknown>;
  try { raw = await req.json(); } catch { return bad("Invalid request"); }

  const checked = validateQuickPost(raw);
  if ("error" in checked) return bad(checked.error);
  const input = checked.input;

  if (raw.addedByAdmin === true) {
    const me = session.user.email ? await getUserByEmail(session.user.email) : null;
    if (me?.role !== "admin") return bad("Admins only", 403);
    if (!input.originalPostUrl) return bad("Add the link to the original post.");
    if (raw.permission !== true) return bad("Confirm you have the poster's permission.");
    input.addedByAdmin = true;
  }

  try {
    const post = await createQuickPost(input, session.user.id);
    revalidateQuickPosts();
    await alertSubscribersAboutListing({
      kind: post.kind, title: post.title, url: `${MGP_ORIGIN}/quick-posts/${post.id}`,
      ageGroups: post.ages, gender: post.gender, states: post.states, city: post.city,
    });
    return NextResponse.json({ success: true, id: post.id });
  } catch (err) {
    if (err instanceof QuickPostLinksPendingError) return bad(err.message, 503);
    if (err instanceof MigrationPendingError) return bad("Quick Posts are not switched on yet. Please try again soon.", 503);
    console.error("quick post create failed", err);
    return bad("Could not publish your post.", 500);
  }
}
