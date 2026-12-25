import { NextResponse } from "next/server";
import { getUserByEmail, createPasswordResetToken } from "@/lib/db";
import { Resend } from "resend";
import { resetPasswordHtml } from "@/lib/e17-emails/emails";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const BASE_URL = process.env.NEXTAUTH_URL || "https://www.soccer-near-me.com";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const user = await getUserByEmail(email);
    // Always return success to prevent email enumeration
    if (!user) {
      return NextResponse.json({ success: true });
    }

    const token = "rst" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await createPasswordResetToken(email, token, expiresAt);

    const resetUrl = `${BASE_URL}/reset-password?token=${token}`;

    if (resend) {
      await resend.emails.send({
        from: "Soccer Near Me <noreply@soccer-near-me.com>",
        to: user.email,
        subject: "Reset your password - Soccer Near Me",
        html: resetPasswordHtml({ first: user.name, resetUrl }),
      });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
