import { NextResponse } from "next/server";
import { checkOptionalHttpUrl } from "@/lib/safe-url";
import { joinParts, listingTextError } from "@/lib/listing-text";
import { alertSubscribersAboutListing } from "@/lib/mgp-alerts";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { MigrationPendingError } from "@/lib/mgp-engagement";
import { applyFirstEventToListingData, revalidateListing, validateEvents } from "@/lib/guest-events";

/** Events rows sent with a guest listing: 400 with per-row errors, else fill the single-event columns. */
function checkGuestEvents(data: Record<string, string>): NextResponse | null {
  if (!data?.events) return null;
  let parsed: unknown;
  try { parsed = JSON.parse(data.events); } catch { return NextResponse.json({ error: "Invalid events" }, { status: 400 }); }
  const { errors } = validateEvents(parsed);
  const first = Object.entries(errors)[0];
  if (first) return NextResponse.json({ error: `Event ${Number(first[0]) + 1}: ${first[1]}`, eventErrors: errors }, { status: 400 });
  applyFirstEventToListingData(data);
  return null;
}
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { notifyNewListing } from "@/lib/notifications";
import { sendWelcomeForNewListing } from "@/lib/listing-welcome";
import { getListingPath } from "@/lib/utils";
import { sendTryoutOnMgpEmail } from "@/lib/mgp-signup-emails";
import {
  getListingsByUserId,
  getListingData,
  getListingDataAdmin,
  updateListingAdmin,
  getUserByEmail,
  createClubListing,
  saveDirectoryArtChoice,
  createTeamListing,
  createTrainerListing,
  createCampListing,
  createGuestListing,
  createTournamentListing,
  createFutsalListing,
  createTripListing,
  createMarketplaceListing,
  createPlayerProfile,
  createPodcastListing,
  createFacebookGroupListing,
  createInstagramPageListing,
  createTikTokPageListing,
  createServiceListing,
  createSoccerBookListing,
  createPhotoVideoServiceListing,
  createTryoutListing,
  createSpecialEventListing,
  createRecruiterListing,
  createConsultantListing,
  createTrainingAppListing,
  createBlogListing,
  createYoutubeChannelListing,
  createScrimmageListing,
  updateListing,
  archiveListing,
  deleteListing,
  createFundraiser,
  getListingOwnerIdById,
  joinSeriesOfBook,
  getGuestStoredText,
} from "@/lib/db";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const id = searchParams.get("id");

    // Return single listing data for editing
    if (type && id) {
      // Try owner-scoped first, fall back to admin if user is admin
      let data = await getListingData(type, id, session.user.id);
      if (!data && session.user.email) {
        const user = await getUserByEmail(session.user.email);
        if (user?.role === "admin") {
          data = await getListingDataAdmin(type, id);
        }
      }
      if (!data) {
        return NextResponse.json({ error: "Listing not found" }, { status: 404 });
      }
      return NextResponse.json(data);
    }

    // Return all listings for dashboard
    const listings = await getListingsByUserId(session.user.id);
    return NextResponse.json(listings);
  } catch (err) {
    console.error("Failed to fetch listings:", err);
    return NextResponse.json({ error: "Failed to fetch listings", detail: err instanceof Error ? err.message : "Unknown" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { type, data, seriesBookId } = await req.json();
    if (data && !checkOptionalHttpUrl(data.originalPostUrl).ok) {
      return NextResponse.json({ error: "Original post link must be a full http:// or https:// URL" }, { status: 400 });
    }
    if (type === "guest" && data) {
      const evErr = checkGuestEvents(data);
      if (evErr) return evErr;
      const tooLong = listingTextError({ title: data.teamName, description: data.description }, { title: "Team name", description: "Description" });
      if (tooLong) return NextResponse.json({ error: tooLong }, { status: 400 });
    }
    let slug: string;

    switch (type) {
      case "club":
        slug = await createClubListing(data, session.user.id);
        if (data.useDirectoryArt === "true") await saveDirectoryArtChoice("club", { slug }, true);
        break;
      case "team":
        slug = await createTeamListing(data, session.user.id);
        if (data.useDirectoryArt === "true") await saveDirectoryArtChoice("team", { slug }, true);
        break;
      case "trainer":
        slug = await createTrainerListing(data, session.user.id);
        break;
      case "camp":
        slug = await createCampListing(data, session.user.id);
        break;
      case "guest":
        slug = await createGuestListing(data, session.user.id);
        // With Events rows, each event runs the matcher as it is saved (lib/guest-events).
        if (!data.events) await alertSubscribersAboutListing({
          kind: "team", title: joinParts([data.teamName, data.tournament], ": "), url: `${MGP_ORIGIN}/guest-play/${slug}`,
          ageGroup: data.ageGroup, gender: data.gender, state: data.state, city: data.city,
        });
        break;
      case "tournament":
        slug = await createTournamentListing(data, session.user.id);
        break;
      case "futsal":
        slug = await createFutsalListing(data, session.user.id);
        break;
      case "trip":
        slug = await createTripListing(data, session.user.id);
        break;
      case "marketplace":
        slug = await createMarketplaceListing(data, session.user.id);
        break;
      case "equipment":
        data.category = "Equipment";
        slug = await createMarketplaceListing(data, session.user.id);
        break;
      case "gear":
        data.category = "Gear";
        slug = await createMarketplaceListing(data, session.user.id);
        break;
      case "books":
        data.category = "Books";
        slug = await createMarketplaceListing(data, session.user.id);
        break;
      case "showcase":
        data.campType = "College Showcase";
        slug = await createCampListing(data, session.user.id);
        break;
      case "player":
        slug = await createPlayerProfile(data, session.user.id);
        break;
      case "podcast":
        slug = await createPodcastListing(data, session.user.id);
        break;
      case "fbgroup":
        slug = await createFacebookGroupListing(data, session.user.id);
        break;
      case "instagrampage":
        slug = await createInstagramPageListing(data, session.user.id);
        break;
      case "tiktokpage":
        slug = await createTikTokPageListing(data, session.user.id);
        break;
      case "service":
        slug = await createServiceListing(data, session.user.id);
        break;
      case "soccerbook":
        slug = await createSoccerBookListing(data, session.user.id);
        break;
      case "photovideo":
        slug = await createPhotoVideoServiceListing(data, session.user.id);
        break;
      case "tryout":
        slug = await createTryoutListing(data, session.user.id);
        break;
      case "specialevent":
        slug = await createSpecialEventListing(data, session.user.id);
        break;
      case "recruiter":
        slug = await createRecruiterListing(data, session.user.id);
        break;
      case "consultant":
        slug = await createConsultantListing(data, session.user.id);
        break;
      case "trainingapp":
        slug = await createTrainingAppListing(data, session.user.id);
        break;
      case "blog":
        slug = await createBlogListing(data, session.user.id);
        break;
      case "ebook":
        data.category = "Ebook";
        slug = await createMarketplaceListing(data, session.user.id);
        break;
      case "giveaway":
        data.category = "Giveaway";
        slug = await createMarketplaceListing(data, session.user.id);
        break;
      case "youtube":
        slug = await createYoutubeChannelListing(data, session.user.id);
        break;
      case "scrimmage":
        slug = await createScrimmageListing(data, session.user.id);
        break;
      case "fundraiser":
        slug = await createFundraiser({
          title: data.name,
          description: data.description,
          goal: data.goal && !isNaN(Number(data.goal)) ? String(Math.round(Number(data.goal) * 100)) : "",
          coachName: data.coachName,
          coachEmail: data.contactEmail,
          coachPhone: data.phone,
          websiteUrl: data.website,
          facebookUrl: data.facebookUrl,
          instagramUrl: data.instagramUrl,
          heroImageUrl: data.imageUrl,
          tags: data.tags,
          photos: data.photos,
          videoUrl: data.videoUrl,
          teamPhoto: data.teamPhoto,
          announcementHeading: data.announcementHeading,
          announcementText: data.announcementText,
          announcementImage: data.announcementImage,
          announcementCta: data.announcementCta,
          announcementCtaUrl: data.announcementCtaUrl,
          announcementHeading2: data.announcementHeading2,
          announcementText2: data.announcementText2,
          announcementImage2: data.announcementImage2,
          announcementCta2: data.announcementCta2,
          announcementCtaUrl2: data.announcementCtaUrl2,
          announcementHeading3: data.announcementHeading3,
          announcementText3: data.announcementText3,
          announcementImage3: data.announcementImage3,
          announcementCta3: data.announcementCta3,
          announcementCtaUrl3: data.announcementCtaUrl3,
          roster: data.roster,
        }, session.user.id);
        break;
      default:
        return NextResponse.json({ error: "Invalid listing type" }, { status: 400 });
    }

    // "+ New Book" on a book page: the new book joins that book's series.
    // The listing already exists, so a failure here must not report the save as failed.
    if (type === "soccerbook" && typeof seriesBookId === "string" && seriesBookId) {
      try {
        const ownerId = await getListingOwnerIdById("soccerbook", seriesBookId);
        const user = session.user.email ? await getUserByEmail(session.user.email) : null;
        if (ownerId === session.user.id || user?.role === "admin") {
          await joinSeriesOfBook(seriesBookId, slug);
        }
      } catch (err) {
        console.error("Failed to add new book to series:", err);
      }
    }

    // A player open to guest play: coaches with player alerts in that state hear about it (Neil 2026-12-22).
    if (type === "player" && data.availableForGuestPlay === "true") {
      const g = String(data.gender || "");
      await alertSubscribersAboutListing({
        kind: "player", title: String(data.playerName || "New guest player"), url: `${MGP_ORIGIN}/players/${slug}`,
        ageGroup: data.birthYear || undefined, gender: /^m/i.test(g) ? "Boys" : /^f/i.test(g) ? "Girls" : g || undefined,
        state: data.state || undefined, city: data.city || undefined,
      });
    }

    // Send notifications (don't block the response)
    notifyNewListing(type, data, slug).catch(() => {});
    // The owner's welcome goes out on its own now; awaited so the function is not frozen before it sends.
    await sendWelcomeForNewListing(type, slug);
    // Tryouts also show on myguestplayers.com/tryouts: tell the owner (Neil 2026-12-17).
    if (type === "tryout") await sendTryoutOnMgpEmail(session.user, String(data.name || "Your tryout"));

    return NextResponse.json({ success: true, slug });
  } catch (err) {
    console.error("Failed to create listing:", err);
    return NextResponse.json({ error: "Failed to create listing", detail: err instanceof Error ? err.message : "Unknown" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { type, id, data } = await req.json();
    if (!type || !id || !data) {
      return NextResponse.json({ error: "Missing type, id, or data" }, { status: 400 });
    }
    if (!checkOptionalHttpUrl(data.originalPostUrl).ok) {
      return NextResponse.json({ error: "Original post link must be a full http:// or https:// URL" }, { status: 400 });
    }

    if (type === "guest") {
      const evErr = checkGuestEvents(data);
      if (evErr) return evErr;
      // Over-limit text that is unchanged from what is stored (older listings) is accepted as is.
      const stored = await getGuestStoredText(id);
      const tooLong = listingTextError(
        {
          title: stored && data.teamName === stored.teamName ? undefined : data.teamName,
          description: stored && data.description === stored.description ? undefined : data.description,
        },
        { title: "Team name", description: "Description" },
      );
      if (tooLong) return NextResponse.json({ error: tooLong }, { status: 400 });
    }

    let updated = await updateListing(type, id, data, session.user.id);
    if (!updated && session.user.email) {
      const user = await getUserByEmail(session.user.email);
      if (user?.role === "admin") {
        updated = await updateListingAdmin(type, id, data);
      }
    }
    if (!updated) {
      return NextResponse.json({ error: "Listing not found or not authorized" }, { status: 404 });
    }
    if ((type === "club" || type === "team") && (data.useDirectoryArt === "true" || data.useDirectoryArt === "false")) {
      await saveDirectoryArtChoice(type, { id }, data.useDirectoryArt === "true");
    }
    // Get the slug for redirect
    const { getListingSlugById } = await import("@/lib/db");
    const slug = await getListingSlugById(type, id) || id;
    revalidatePath(getListingPath(type, slug));
    if (type === "guest") revalidateListing(slug);
    return NextResponse.json({ success: true, slug, type });
  } catch (err) {
    if (err instanceof MigrationPendingError) {
      return NextResponse.json({ error: "Several events per listing are not switched on yet. Save one event for now." }, { status: 503 });
    }
    if (err instanceof Error && /^Event \d+: /.test(err.message)) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof Error && err.message === "SLUG_TAKEN") {
      return NextResponse.json({ error: "That URL slug is already taken. Please choose a different one." }, { status: 409 });
    }
    console.error("Failed to update listing:", err);
    return NextResponse.json({ error: "Failed to update listing", detail: err instanceof Error ? err.message : "Unknown" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id || !session?.user?.email) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { type, id, action } = await req.json();
    const user = await getUserByEmail(session.user.email);
    const isAdmin = user?.role === "admin";
    const { getListingSlugById } = await import("@/lib/db");
    const slug = await getListingSlugById(type, id) || id;

    if (action === "restore") {
      const { restoreListing } = await import("@/lib/db");
      const restored = await restoreListing(type, id, session.user.id, isAdmin);
      if (!restored) {
        return NextResponse.json({ error: "Listing not found or not authorized" }, { status: 404 });
      }
      revalidatePath(getListingPath(type, slug));
      return NextResponse.json({ success: true });
    }

    const archived = await archiveListing(type, id, session.user.id, isAdmin);
    if (!archived) {
      return NextResponse.json({ error: "Listing not found or not authorized" }, { status: 404 });
    }
    revalidatePath(getListingPath(type, slug));
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to update listing" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id || !session?.user?.email) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  try {
    const { type, id } = await req.json();
    const user = await getUserByEmail(session.user.email);
    const isAdmin = user?.role === "admin";
    const { getListingSlugById } = await import("@/lib/db");
    const slug = await getListingSlugById(type, id) || id;
    const deleted = await deleteListing(type, id, session.user.id, isAdmin);
    if (!deleted) {
      return NextResponse.json({ error: "Listing not found or not authorized" }, { status: 404 });
    }
    revalidatePath(getListingPath(type, slug));
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete listing" }, { status: 500 });
  }
}
