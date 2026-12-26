import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { patchListingField, getListingSlugById } from "@/lib/db";
import { getListingPath } from "@/lib/utils";
import { listingTextError } from "@/lib/listing-text";

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { type, id, field } = body;
    let { value } = body;
    if (!type || !id || !field || value === undefined) {
      return NextResponse.json({ error: "Missing type, id, field, or value" }, { status: 400 });
    }

    // Guest opportunity website (Neil 2026-12-26): only that listing type has website_url; must be a web address.
    if (field === "websiteUrl") {
      if (type !== "guest") return NextResponse.json({ error: "Not available for this listing." }, { status: 400 });
      let site = String(value ?? "").trim().slice(0, 300);
      if (site && !/^https?:\/\//i.test(site)) site = `https://${site}`;
      if (site && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(site)) return NextResponse.json({ error: "Website must be a web address, like www.yourteam.com." }, { status: 400 });
      value = site;
    }

    if (type === "guest" && (field === "teamName" || field === "description")) {
      const tooLong = field === "teamName"
        ? listingTextError({ title: value }, { title: "Team name", description: "Description" })
        : listingTextError({ description: value });
      if (tooLong) return NextResponse.json({ error: tooLong }, { status: 400 });
    }

    const isAdmin = (session.user as { role?: string }).role === "admin";

    // Admin: no user_id check. Owner: patchListingField checks user_id match.
    const updated = await patchListingField(
      type, id, field, value,
      isAdmin ? undefined : session.user.id
    );

    if (!updated) {
      return NextResponse.json({ error: "Update failed or not authorized" }, { status: 404 });
    }

    // Show the edit on the public page right away instead of after the hourly refresh.
    try {
      const slug = await getListingSlugById(type, id);
      if (slug) revalidatePath(getListingPath(type, slug));
    } catch {}

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to update field" }, { status: 500 });
  }
}
