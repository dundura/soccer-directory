import { NextResponse } from "next/server";
import { Resend } from "resend";
import { auth } from "@/lib/auth";
import { createReviewInvitation, getListingOwnerIdById, getListingNameById } from "@/lib/db";
import { reviewInviteHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const BASE_URL = "https://www.soccer-near-me.com";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "You must be signed in" }, { status: 401 });
  }

  const { listingType, listingId, email, name } = await req.json();

  if (!listingType || !listingId || !email?.trim()) {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  // Verify the user owns this listing or is an admin
  const isAdmin = (session.user as { role?: string }).role === "admin";
  if (!isAdmin) {
    const ownerId = await getListingOwnerIdById(listingType, listingId);
    if (ownerId !== session.user.id) {
      return NextResponse.json({ error: "You can only invite reviews for your own listings" }, { status: 403 });
    }
  }

  try {
    const { token } = await createReviewInvitation(listingType, listingId, email.trim(), name?.trim() || undefined, session.user.id);
    const listingName = await getListingNameById(listingType, listingId);
    const reviewUrl = `${BASE_URL}/api/reviews/accept/${token}`;

    if (resend) {
      await sendWithDailyBcc(resend, "snm-review-invite", {
        from: "Soccer Near Me <notifications@soccer-near-me.com>",
        to: [email.trim()],
        subject: `You're invited to review ${listingName || "a listing"} on Soccer Near Me`,
        html: reviewInviteHtml({
          first: name?.trim() || "", listingName: listingName || "a listing", listingType,
          reviewUrl, subject: `You're invited to review ${listingName || "a listing"} on Soccer Near Me`,
        }),
      }).catch(() => {});
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to send invitation" }, { status: 500 });
  }
}
