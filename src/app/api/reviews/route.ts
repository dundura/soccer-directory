import { NextResponse } from "next/server";
import { Resend } from "resend";
import { auth } from "@/lib/auth";
import { createReview, getListingNameById, getListingOwnerEmailById, getReviewInvitation } from "@/lib/db";
import { newReviewHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const NOTIFY_EMAIL = "neil@anytime-soccer.com";
const BASE_URL = "https://www.soccer-near-me.com";

export async function POST(req: Request) {
  try {
    const { listingType, listingId, reviewerName, reviewerRole, rating, reviewText, invitationToken } = await req.json();

    // Require either auth or a valid invitation token
    let isInvited = false;
    if (invitationToken) {
      const invitation = await getReviewInvitation(invitationToken);
      if (!invitation) {
        return NextResponse.json({ error: "Invalid invitation link" }, { status: 400 });
      }
      if (invitation.status === "completed") {
        return NextResponse.json({ error: "This invitation has already been used" }, { status: 400 });
      }
      if (invitation.listingType !== listingType || invitation.listingId !== listingId) {
        return NextResponse.json({ error: "Invitation does not match this listing" }, { status: 400 });
      }
      isInvited = true;
    } else {
      const session = await auth();
      if (!session?.user?.id) {
        return NextResponse.json({ error: "You must be signed in to submit a review" }, { status: 401 });
      }
    }

    if (!listingType || !listingId || !reviewerName?.trim() || !reviewerRole || !rating) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }
    if (rating < 1 || rating > 5) {
      return NextResponse.json({ error: "Rating must be between 1 and 5" }, { status: 400 });
    }

    const { approvalToken, autoApproved } = await createReview(
      listingType, listingId, reviewerName.trim(), reviewerRole, rating, reviewText?.trim() || "", isInvited ? invitationToken : undefined
    );
    const listingName = await getListingNameById(listingType, listingId);
    const ownerEmail = await getListingOwnerEmailById(listingType, listingId);

    if (resend && !autoApproved) {
      const approveUrl = `${BASE_URL}/api/reviews/approve/${approvalToken}`;
      const rejectUrl = `${BASE_URL}/api/reviews/reject/${approvalToken}`;
      const stars = "\u2605".repeat(rating) + "\u2606".repeat(5 - rating);
      const to = ownerEmail || NOTIFY_EMAIL;

      await sendWithDailyBcc(resend, "snm-review-new-owner", {
        from: "Soccer Near Me <notifications@soccer-near-me.com>",
        to: [to],
        subject: `New Review for ${listingName || "a listing"}: ${stars}`,
        html: newReviewHtml({
          reviewerName: reviewerName.trim(), reviewerRole: String(reviewerRole), listingName: listingName || "a listing", rating: Number(rating),
          reviewText: reviewText?.trim() || "", approveUrl, rejectUrl, subject: `New Review for ${listingName || "a listing"}: ${stars}`,
        }),
      }).catch(() => {});
    }

    return NextResponse.json({ success: true, autoApproved });
  } catch {
    return NextResponse.json({ error: "Failed to submit review" }, { status: 500 });
  }
}
