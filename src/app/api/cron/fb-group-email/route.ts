import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { Resend } from "resend";
import { shareListingHtml } from "@/lib/e17-emails/emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

export const dynamic = "force-dynamic";

const sql = neon(process.env.DATABASE_URL!);
const resend = new Resend(process.env.RESEND_API_KEY!);
const NOTIFY_EMAIL = "neil@anytime-soccer.com";

// All listing tables we want to send the Facebook group email for
const LISTING_TABLES: { table: string; nameCol: string; type: string }[] = [
  { table: "clubs", nameCol: "name", type: "club" },
  { table: "teams", nameCol: "name", type: "team" },
  { table: "tryouts", nameCol: "name", type: "tryout" },
  { table: "camps", nameCol: "name", type: "camp" },
  { table: "tournaments", nameCol: "name", type: "tournament" },
  { table: "special_events", nameCol: "name", type: "special event" },
  { table: "trainers", nameCol: "name", type: "trainer" },
  { table: "services", nameCol: "name", type: "service" },
  { table: "training_apps", nameCol: "name", type: "training app" },
  { table: "futsal_teams", nameCol: "name", type: "futsal team" },
  { table: "guest_opportunities", nameCol: "name", type: "guest play opportunity" },
  { table: "recruiters", nameCol: "name", type: "college recruiting advisor" },
  { table: "podcasts", nameCol: "name", type: "podcast" },
  { table: "blogs", nameCol: "name", type: "blog" },
  { table: "youtube_channels", nameCol: "name", type: "YouTube channel" },
  { table: "facebook_groups", nameCol: "name", type: "Facebook group" },
  { table: "instagram_pages", nameCol: "name", type: "Instagram page" },
  { table: "tiktok_pages", nameCol: "name", type: "TikTok page" },
  { table: "marketplace", nameCol: "name", type: "product" },
  { table: "international_trips", nameCol: "name", type: "international trip" },
  { table: "fundraisers", nameCol: "name", type: "fundraiser" },
];

// The email: E17 design (Neil's approved final pass, 2026-12-25), src/lib/e17-emails/emails.ts shareListingHtml.

export async function GET(req: Request) {
  // Verify cron secret to prevent unauthorized access
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let totalSent = 0;
  const errors: string[] = [];

  for (const { table, nameCol, type } of LISTING_TABLES) {
    try {
      // Find listings created ~3 days ago that we haven't emailed yet
      // Window: between 3 and 4 days ago (so the daily cron catches them once)
      const query = `
        SELECT l.id::text, l.${nameCol} as listing_name, u.email as user_email, u.name as user_name
        FROM ${table} l
        JOIN users u ON u.id = l.user_id
        WHERE l.created_at >= NOW() - INTERVAL '4 days'
          AND l.created_at < NOW() - INTERVAL '3 days'
          AND NOT EXISTS (
            SELECT 1 FROM fb_group_emails_sent s
            WHERE s.listing_table = '${table}' AND s.listing_id = l.id::text
          )
          AND u.email IS NOT NULL
          AND u.email != ''
      `;
      const raw = [query] as unknown as TemplateStringsArray;
      const listings = await sql(raw);

      for (const listing of listings) {
        try {
          await sendWithDailyBcc(resend, "snm-fb-group-share", {
            from: "Soccer Near Me <notifications@soccer-near-me.com>",
            to: listing.user_email,
            subject: "Share Your Listing With Thousands of Soccer Families",
            html: shareListingHtml({ first: String(listing.user_name || "").trim().split(/\s+/)[0] || "", listingName: listing.listing_name || "your listing", listingType: type }),
          });

          // Record that we sent this email
          await sql`INSERT INTO fb_group_emails_sent (listing_table, listing_id, user_email) VALUES (${table}, ${listing.id}, ${listing.user_email}) ON CONFLICT DO NOTHING`;

          totalSent++;
        } catch (err) {
          errors.push(`Failed to email ${listing.user_email} for ${table}/${listing.id}: ${err}`);
        }
      }
    } catch (err) {
      errors.push(`Failed to query ${table}: ${err}`);
    }
  }

  return NextResponse.json({
    success: true,
    emailsSent: totalSent,
    errors: errors.length > 0 ? errors : undefined,
  });
}
