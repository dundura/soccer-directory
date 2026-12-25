import { NextResponse } from "next/server";
import { getStripe } from "@/lib/stripe";
import { completeDonation, getFundraiserById } from "@/lib/db";
import { Resend } from "resend";
import type Stripe from "stripe";
import { coachNewDonationHtml, donorThankYouHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");
  if (!sig) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_DONATION_WEBHOOK_SECRET!);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown error";
    console.error("Webhook signature verification failed:", msg);
    return NextResponse.json({ error: `Webhook Error: ${msg}` }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.metadata?.type !== "team_donation") {
      return NextResponse.json({ received: true });
    }

    const paymentIntentId = typeof session.payment_intent === "string"
      ? session.payment_intent
      : session.payment_intent?.id || "";

    const result = await completeDonation(session.id, paymentIntentId);
    if (result) {
      // Get fundraiser info for emails
      try {
        const f = await getFundraiserById(result.fundraiserId);
        if (f) {
          const fundraiser = { title: f.title, slug: f.slug, coach_email: f.coachEmail };
          const amountStr = `$${(result.amount / 100).toFixed(2)}`;
          const fundraiserUrl = `https://www.soccer-near-me.com/fundraiser/${fundraiser.slug}`;

          // Email 1: Thank the donor
          if (resend) {
            await sendWithDailyBcc(resend, "snm-donor-thank-you", {
              from: "Soccer Near Me <notifications@soccer-near-me.com>",
              to: [result.donorEmail],
              subject: `Thank you for your donation to ${fundraiser.title}!`,
              html: donorThankYouHtml({
                donorName: result.donorName, title: fundraiser.title, amount: amountStr, onBehalfOf: result.onBehalfOf, message: result.donorMessage,
                fundraiserUrl, subject: `Thank you for your donation to ${fundraiser.title}!`,
              }),
            }).catch(err => console.error("Failed to send donor email:", err));

            // Email 2: Notify the fundraiser organizer
            if (fundraiser.coach_email) {
              await sendWithDailyBcc(resend, "snm-donation-organizer", {
                from: "Soccer Near Me <notifications@soccer-near-me.com>",
                to: [fundraiser.coach_email as string],
                subject: `New ${amountStr} donation to ${fundraiser.title}!`,
                html: coachNewDonationHtml({
                  donorName: result.donorName, donorEmail: result.donorEmail, title: fundraiser.title, amount: amountStr, onBehalfOf: result.onBehalfOf,
                  message: result.donorMessage, fundraiserUrl, subject: `New ${amountStr} donation to ${fundraiser.title}!`,
                }),
              }).catch(err => console.error("Failed to send organizer email:", err));
            }

            // Email 3: Notify admin
            await resend.emails.send({
              from: "Soccer Near Me <notifications@soccer-near-me.com>",
              to: ["neil@anytime-soccer.com"],
              subject: `Donation: ${amountStr} to ${fundraiser.title} from ${result.donorName}`,
              html: `
                <div style="font-family: sans-serif;">
                  <h2 style="color: #1a365d;">New Donation on Soccer Near Me</h2>
                  <p><strong>Fundraiser:</strong> ${fundraiser.title}</p>
                  <p><strong>Donor:</strong> ${result.donorName} (${result.donorEmail})</p>
                  <p><strong>Amount:</strong> ${amountStr}</p>
                  ${result.onBehalfOf ? `<p><strong>On Behalf Of:</strong> ${result.onBehalfOf}</p>` : ""}
                  ${result.donorMessage ? `<p><strong>Message:</strong> "${result.donorMessage}"</p>` : ""}
                  <p><a href="${fundraiserUrl}">View Fundraiser</a></p>
                </div>
              `,
            }).catch(err => console.error("Failed to send admin email:", err));
          }
        }
      } catch (err) {
        console.error("Error sending donation emails:", err);
      }
    }
  }

  return NextResponse.json({ received: true });
}
