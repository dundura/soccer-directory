import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getUserByEmail } from "@/lib/db";
import { MigrationPendingError } from "@/lib/mgp-engagement";
import { QuickPostLinksPendingError } from "@/lib/mgp-quick-posts";
import { deleteQuickPost, setQuickPostFilled, updateQuickPost, validateQuickPost, revalidateQuickPosts } from "@/lib/mgp-quick-posts";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function who() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const me = session.user.email ? await getUserByEmail(session.user.email) : null;
  return { id: session.user.id, admin: me?.role === "admin" };
}

// Owner (or admin): { action: "edit", ...fields } or { action: "fill", filled }.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await who();
  if (!me) return bad("Please sign in.", 401);
  let raw: Record<string, unknown>;
  try { raw = await req.json(); } catch { return bad("Invalid request"); }
  try {
    let ok: boolean;
    if (raw.action === "fill") {
      ok = await setQuickPostFilled(id, me.id, me.admin, raw.filled !== false);
    } else if (raw.action === "edit") {
      const checked = validateQuickPost(raw);
      if ("error" in checked) return bad(checked.error);
      ok = await updateQuickPost(id, checked.input, me.id, me.admin);
    } else return bad("Invalid request");
    if (!ok) return bad("Only the person who posted this can change it.", 403);
    revalidateQuickPosts();
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof QuickPostLinksPendingError) return bad(err.message, 503);
    if (err instanceof MigrationPendingError) return bad("Quick Posts are not switched on yet.", 503);
    console.error("quick post update failed", err);
    return bad("Could not update the post.", 500);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await who();
  if (!me) return bad("Please sign in.", 401);
  try {
    if (!(await deleteQuickPost(id, me.id, me.admin))) return bad("Only the person who posted this can delete it.", 403);
    revalidateQuickPosts();
    return NextResponse.json({ success: true });
  } catch (err) {
    if (err instanceof QuickPostLinksPendingError) return bad(err.message, 503);
    if (err instanceof MigrationPendingError) return bad("Quick Posts are not switched on yet.", 503);
    console.error("quick post delete failed", err);
    return bad("Could not delete the post.", 500);
  }
}
