import { getListingIdBySlug, hasListingEmail, getListingOwnerById, getListingDataAdmin, recordListingEmail } from "@/lib/db";
import { notifyListingWelcome } from "@/lib/notifications";

/**
 * The owner's welcome, sent automatically when they create a listing (Neil, 2026-11-30).
 * Guarded by listing_emails, so the admin's Send welcome button will not send it twice.
 * Never throws: a failed email must not fail the save.
 */
export async function sendWelcomeForNewListing(type: string, slug: string): Promise<void> {
  try {
    const id = await getListingIdBySlug(type, slug);
    if (!id || (await hasListingEmail(type, id, "welcome"))) return;
    const owner = await getListingOwnerById(type, id);
    if (!owner) return;
    const listing = await getListingDataAdmin(type, id);
    const name = (listing?.name as string) || (listing?.title as string) || "Your listing";
    if (await notifyListingWelcome(type, name, slug, owner)) {
      await recordListingEmail(type, id, "welcome", owner.email);
    }
  } catch (err) {
    console.error("Failed to send the new-listing welcome:", err);
  }
}
