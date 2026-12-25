import { NextResponse } from "next/server";
import { Resend } from "resend";
import { auth } from "@/lib/auth";
import { getFundraiserBySlug, invitePlayerToRoster, getRosterWithPendingByFundraiserId, approveRosterRequest, rejectRosterRequest, getUserEmailById } from "@/lib/db";
import { fundraiserAddedHtml, fundraiserInviteHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const BASE_URL = process.env.NEXTAUTH_URL || "https://www.soccer-near-me.com";

type Ctx = { params: Promise<{ slug: string }> };

// GET — return full roster (including pending) for the owner
export async function GET(_req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { slug } = await params;
  const fundraiser = await getFundraiserBySlug(slug);
  if (!fundraiser) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (fundraiser.userId !== session.user.id) return NextResponse.json({ error: "Not owner" }, { status: 403 });
  const roster = await getRosterWithPendingByFundraiserId(fundraiser.id);
  return NextResponse.json(roster);
}

// POST — invite a player by email
export async function POST(req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { slug } = await params;
  const fundraiser = await getFundraiserBySlug(slug);
  if (!fundraiser) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (fundraiser.userId !== session.user.id) return NextResponse.json({ error: "Not owner" }, { status: 403 });

  const { email } = await req.json();
  if (!email?.trim() || !email.includes("@")) {
    return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
  }

  const { token } = await invitePlayerToRoster(fundraiser.id, email.trim());
  const acceptUrl = `${BASE_URL}/fundraiser/join?token=${token}`;

  if (resend) {
    await sendWithDailyBcc(resend, "snm-fundraiser-invite", {
      from: "Soccer Near Me <notifications@soccer-near-me.com>",
      to: [email.trim()],
      subject: `You're invited to join ${fundraiser.title}!`,
      html: fundraiserInviteHtml({ title: fundraiser.title, acceptUrl, subject: `You're invited to join ${fundraiser.title}!` }),
    }).catch((err) => console.error("Failed to send roster invite:", err));
  }

  return NextResponse.json({ success: true });
}

// PUT — approve or reject a roster request
export async function PUT(req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  const { slug } = await params;
  const fundraiser = await getFundraiserBySlug(slug);
  if (!fundraiser) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (fundraiser.userId !== session.user.id) return NextResponse.json({ error: "Not owner" }, { status: 403 });

  const { action, entryId, userId } = await req.json();

  if (action === "approve") {
    const ok = await approveRosterRequest(entryId, fundraiser.id);
    if (!ok) return NextResponse.json({ error: "Request not found" }, { status: 404 });
    // Notify the player they've been accepted
    if (resend && userId) {
      const playerEmail = await getUserEmailById(userId);
      if (playerEmail) {
        const fundraiserUrl = `${BASE_URL}/fundraiser/${slug}`;
        await sendWithDailyBcc(resend, "snm-fundraiser-added", {
          from: "Soccer Near Me <notifications@soccer-near-me.com>",
          to: [playerEmail],
          subject: `You've been added to the roster: ${fundraiser.title}!`,
          html: fundraiserAddedHtml({ title: fundraiser.title, fundraiserUrl, subject: `You've been added to the roster: ${fundraiser.title}!` }),
        }).catch((err) => console.error("Failed to send approval email:", err));
      }
    }
    return NextResponse.json({ success: true });
  }

  if (action === "reject") {
    const ok = await rejectRosterRequest(entryId, fundraiser.id);
    if (!ok) return NextResponse.json({ error: "Request not found" }, { status: 404 });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
