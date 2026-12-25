import { NextResponse } from "next/server";
import { Resend } from "resend";
import { auth } from "@/lib/auth";
import { getFundraiserBySlug, requestToJoinRoster, getUserRosterEntryForFundraiser } from "@/lib/db";
import { fundraiserRosterRequestHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const BASE_URL = process.env.NEXTAUTH_URL || "https://www.soccer-near-me.com";

type Ctx = { params: Promise<{ slug: string }> };

// GET — check if user already has a roster entry
export async function GET(_req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ status: "unauthenticated" });
  const { slug } = await params;
  const fundraiser = await getFundraiserBySlug(slug);
  if (!fundraiser) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const entry = await getUserRosterEntryForFundraiser(fundraiser.id, session.user.id);
  if (entry) return NextResponse.json({ status: entry.inviteStatus });
  return NextResponse.json({ status: "none" });
}

// POST — request to join the roster
export async function POST(req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "You must sign in or create an account first" }, { status: 401 });
  }
  const { slug } = await params;
  const fundraiser = await getFundraiserBySlug(slug);
  if (!fundraiser) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { playerName, position, ageGroup, photoUrl, bio } = await req.json();
  if (!playerName?.trim()) return NextResponse.json({ error: "Name is required" }, { status: 400 });

  await requestToJoinRoster(fundraiser.id, session.user.id, {
    playerName: playerName.trim(),
    position: position?.trim() || undefined,
    ageGroup: ageGroup?.trim() || undefined,
    photoUrl: photoUrl?.trim() || undefined,
    bio: bio?.trim() || undefined,
  });

  // Notify the fundraiser owner
  if (resend && fundraiser.coachEmail) {
    const editUrl = `${BASE_URL}/fundraiser/${slug}/edit`;
    await sendWithDailyBcc(resend, "snm-fundraiser-roster-request", {
      from: "Soccer Near Me <notifications@soccer-near-me.com>",
      to: [fundraiser.coachEmail],
      subject: `Roster request: ${playerName.trim()} wants to join ${fundraiser.title}`,
      html: fundraiserRosterRequestHtml({
        playerName: playerName.trim(), title: fundraiser.title, position: position?.trim() || "", ageGroup: ageGroup?.trim() || "", editUrl,
        subject: `Roster request: ${playerName.trim()} wants to join ${fundraiser.title}`,
      }),
    }).catch((err) => console.error("Failed to send roster request email:", err));
  }

  return NextResponse.json({ success: true });
}
