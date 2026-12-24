import { NextResponse } from "next/server";
import { burstLimited, claimResend, ipHash, sendConfirm } from "@/lib/best-fit/requests";
import { verifyToken } from "@/lib/best-fit/token";

// "Resend the email" on the check-inbox screen: at most 3 confirm emails per request, one a minute.
export async function POST(req: Request) {
  try {
    const { rid } = (await req.json().catch(() => ({}))) as { rid?: string };
    const id = verifyToken("r", rid);
    if (!id || id === "expired") return NextResponse.json({ error: "Please fill in the form again." }, { status: 400 });
    const ip = ipHash((req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local");
    if (burstLimited(`r:${ip}`, 5, 10 * 60_000)) return NextResponse.json({ error: "Please wait a minute and try again." }, { status: 429 });
    const r = await claimResend(id);
    if (r === "wait") return NextResponse.json({ error: "We just sent it. Please wait a minute, and check your spam folder." }, { status: 429 });
    if (!r) return NextResponse.json({ error: "Already confirmed, or the request was not found." }, { status: 400 });
    await sendConfirm(r);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[best-fit] resend failed", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
