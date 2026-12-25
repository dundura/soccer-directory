import { Resend } from "resend";
import { enrollFollowups } from "@/lib/snm-mgp-followups";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const NOTIFY_EMAIL = "neil@anytime-soccer.com";

const TYPE_LABELS: Record<string, string> = {
  club: "Club",
  team: "Team",
  trainer: "Trainer",
  camp: "Camp",
  guest: "Guest Play Opportunity",
  tournament: "Tournament",
  futsal: "Futsal Team",
  trip: "International Trip",
  marketplace: "Equipment",
  equipment: "Equipment",
  books: "Equipment",
  showcase: "College Showcase",
  player: "Player Profile",
  service: "Product / Service",
  podcast: "Podcast",
  fbgroup: "Facebook Group",
  tryout: "Tryout",
  specialevent: "Special Event",
  recruiter: "College Recruiting Advisor",
  trainingapp: "Training App",
  blog: "Blog",
  youtube: "YouTube Channel",
  soccerbook: "Soccer Book",
};

// ── Email notification ──────────────────────────────────────

export async function notifyNewListing(type: string, data: Record<string, string>, slug: string) {
  const label = TYPE_LABELS[type] || type;
  const name = data.name || data.teamName || data.playerName || data.title || "Unknown";
  const city = data.city || "";
  const state = data.state || "";
  const email = data.email || data.contactEmail || "";
  const phone = data.phone || "";
  const description = data.description || "";
  const listingUrl = `https://www.soccer-near-me.com/${typeToPath(type)}/${slug}`;

  // Send email via Resend
  if (resend) {
    try {
      await resend.emails.send({
        from: "Soccer Near Me <notifications@soccer-near-me.com>",
        to: NOTIFY_EMAIL,
        subject: `⏳ New ${label} Needs Approval: ${name} — ${city}, ${state}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px;">
            <div style="background: #FEF3C7; border: 1px solid #F59E0B; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;">
              <strong style="color: #92400E;">Action Required:</strong>
              <span style="color: #92400E;"> This listing is already live. Send them their welcome from the admin.</span>
            </div>
            <h2 style="color: #1a365d;">New ${label} Listed on Soccer Near Me</h2>
            <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
              <tr><td style="padding: 8px 0; color: #666; width: 120px;">Name</td><td style="padding: 8px 0; font-weight: bold;">${name}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Type</td><td style="padding: 8px 0;">${label}</td></tr>
              <tr><td style="padding: 8px 0; color: #666;">Location</td><td style="padding: 8px 0;">${city}, ${state}</td></tr>
              ${email ? `<tr><td style="padding: 8px 0; color: #666;">Email</td><td style="padding: 8px 0;"><a href="mailto:${email}">${email}</a></td></tr>` : ""}
              ${phone ? `<tr><td style="padding: 8px 0; color: #666;">Phone</td><td style="padding: 8px 0;">${phone}</td></tr>` : ""}
            </table>
            ${description ? `<p style="color: #444; line-height: 1.6;">${description.substring(0, 300)}${description.length > 300 ? "..." : ""}</p>` : ""}
            <div style="margin-top: 16px; display: flex; gap: 12px;">
              <a href="${listingUrl}" style="display: inline-block; padding: 12px 24px; background: #DC373E; color: white; text-decoration: none; border-radius: 8px;">View Listing</a>
              <a href="https://www.soccer-near-me.com/admin" style="display: inline-block; padding: 12px 24px; background: #1a365d; color: white; text-decoration: none; border-radius: 8px;">Go to Admin Panel</a>
            </div>
          </div>
        `,
      });
    } catch (err) {
      console.error("Failed to send notification email:", err);
    }
  }

  // Send to GoHighLevel
  await sendToGHL(type, data, slug);
}

// ── GoHighLevel integration ─────────────────────────────────

async function sendToGHL(type: string, data: Record<string, string>, slug: string) {
  const apiKey = process.env.GHL_API_KEY;
  const locationId = process.env.GHL_LOCATION_ID;
  if (!apiKey || !locationId) return;

  const label = TYPE_LABELS[type] || type;
  const name = data.name || data.teamName || data.playerName || data.title || "Unknown";
  const email = data.email || data.contactEmail || "";
  const phone = data.phone || "";
  const city = data.city || "";
  const state = data.state || "";
  const listingUrl = `https://www.soccer-near-me.com/${typeToPath(type)}/${slug}`;

  try {
    // Create or update contact in GHL
    const res = await fetch("https://services.leadconnectorhq.com/contacts/", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Version": "2021-07-28",
      },
      body: JSON.stringify({
        locationId,
        name,
        email: email || undefined,
        phone: phone || undefined,
        city,
        state,
        tags: [`soccernearme`, `listing-${type}`],
        source: "Soccer Near Me",
        customFields: [
          { key: "listing_type", field_value: label },
          { key: "listing_url", field_value: listingUrl },
          { key: "listing_name", field_value: name },
        ],
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("GHL API error:", res.status, err);
    }
  } catch (err) {
    console.error("Failed to send to GHL:", err);
  }
}

function typeToPath(type: string): string {
  const paths: Record<string, string> = {
    club: "clubs",
    team: "teams",
    trainer: "trainers",
    camp: "camps",
    guest: "guest-play",
    tournament: "tournaments",
    futsal: "futsal",
    trip: "international-trips",
    marketplace: "shop",
    equipment: "shop",
    books: "shop",
    showcase: "camps",
    player: "players",
    service: "services",
    podcast: "podcasts",
    fbgroup: "facebook-groups",
    instagrampage: "instagram-pages",
    tiktokpage: "tiktok-pages",
    tryout: "tryouts",
    specialevent: "special-events",
    recruiter: "college-recruiting",
    trainingapp: "training-apps",
    blog: "blogs",
    youtube: "youtube-channels",
    soccerbook: "books-and-authors",
    photovideo: "photo-video-services",
    scrimmage: "scrimmages",
    fundraiser: "fundraisers",
    ebook: "ebooks",
    giveaway: "giveaways",
  };
  return paths[type] || type;
}

// ── Post/Blog creation notification ─────────────────────────

export async function notifyNewPost(
  type: string,
  listingName: string,
  userName: string,
  postTitle: string | undefined,
  postUrl: string,
) {
  if (!resend) return;

  const label = TYPE_LABELS[type] || type;
  const isBlog = !!postTitle;
  const subject = isBlog
    ? `New Blog Post: "${postTitle}" by ${listingName}`
    : `New Post by ${listingName}`;

  try {
    await resend.emails.send({
      from: "Soccer Near Me <notifications@soccer-near-me.com>",
      to: NOTIFY_EMAIL,
      subject,
      html: `
        <div style="font-family: sans-serif; max-width: 600px;">
          <h2 style="color: #1a365d;">New ${isBlog ? "Blog Post" : "Post"} Created</h2>
          <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
            <tr><td style="padding: 8px 0; color: #666; width: 120px;">Listing</td><td style="padding: 8px 0; font-weight: bold;">${listingName}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Type</td><td style="padding: 8px 0;">${label}</td></tr>
            <tr><td style="padding: 8px 0; color: #666;">Author</td><td style="padding: 8px 0;">${userName}</td></tr>
            ${postTitle ? `<tr><td style="padding: 8px 0; color: #666;">Title</td><td style="padding: 8px 0; font-weight: bold;">${postTitle}</td></tr>` : ""}
          </table>
          <div style="margin-top: 16px;">
            <a href="${postUrl}" style="display: inline-block; padding: 12px 24px; background: #DC373E; color: white; text-decoration: none; border-radius: 8px;">View Post</a>
          </div>
        </div>
      `,
    });
  } catch (err) {
    console.error("Failed to send post notification email:", err);
  }
}

// ── Featured listing notification ───────────────────────────

/** listingId: lets the club follow-ups link to the listing's edit page. */
export async function notifyListingFeatured(type: string, listingName: string, slug: string, ownerEmail: string, listingId?: string) {
  if (!resend || !ownerEmail) return;

  const label = TYPE_LABELS[type] || type;
  const listingUrl = `https://www.soccer-near-me.com/${typeToPath(type)}/${slug}`;

  try {
    await resend.emails.send({
      from: "Soccer Near Me <notifications@soccer-near-me.com>",
      to: [ownerEmail],
      bcc: [NOTIFY_EMAIL],
      subject: `Your ${label} has been featured on Soccer Near Me!`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px;">
          <div style="background: #FEF3C7; border-radius: 12px; padding: 24px; text-align: center; margin-bottom: 24px;">
            <span style="font-size: 48px;">&#11088;</span>
            <h1 style="color: #1a365d; margin: 12px 0 4px;">Congratulations!</h1>
            <p style="color: #92400E; font-size: 16px; margin: 0;">Your listing has been featured</p>
          </div>
          <p style="color: #333; font-size: 15px; line-height: 1.6;">
            Great news! <strong>${listingName}</strong> has been selected as a <strong>Featured ${label}</strong> on Soccer Near Me.
          </p>
          <p style="color: #666; font-size: 14px; line-height: 1.6;">
            Featured listings appear at the top of search results and are highlighted with a special badge, giving you greater visibility to families and players looking for soccer resources in your area.
          </p>
          <div style="text-align: center; margin: 28px 0;">
            <a href="${listingUrl}" style="display: inline-block; padding: 14px 32px; background: #DC373E; color: white; text-decoration: none; border-radius: 10px; font-weight: bold; font-size: 15px;">View Your Listing</a>
          </div>
          <p style="color: #999; font-size: 13px; text-align: center;">
            Thank you for being part of the Soccer Near Me community!
          </p>
        </div>
      `,
    });
    // Club/coach follow-ups: day 3, 7, 14 (E04, Neil 2026-12-25).
    await enrollFollowups({ email: ownerEmail, source: "snm-featured", listing: { type, id: listingId } });
  } catch (err) {
    console.error("Failed to send featured notification email:", err);
  }
}

const LISTING_LIVE_HERO = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/uploads/email/listing-live/v1/listing-live.jpg";

const escHtml = (s: string) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/**
 * The listing-live welcome (v2, 2026-12-24): photo banner, short note, one tips card, navy pill button.
 * `heroUrl` lets the sample send swap in an inline cid image; live sends use the CloudFront banner.
 */
export function listingWelcomeHtml({ first, listingName, label, listingUrl, past = false, heroUrl = LISTING_LIVE_HERO }: { first: string; listingName: string; label: string; listingUrl: string; past?: boolean; heroUrl?: string }) {
  void label;
  const name = escHtml(listingName);
  const hi = escHtml(first || "there");
  const url = escHtml(listingUrl);
  const intro = past
    ? `Thanks for being on Soccer Near Me with <strong>${name}</strong>. Here are a few ways to help more families find it.`
    : `Thanks for listing <strong>${name}</strong> on Soccer Near Me. Your page is live and ready to share.`;
  const preheader = past ? "A few easy ways to help families find your listing." : "Your listing is ready to share. Here's how to help families find it.";
  const tip = (title: string, text: string) => `
                  <tr><td width="18" valign="top" style="padding:8px 0 0;font:bold 16px/23px Arial,Helvetica,sans-serif;color:#DC373E;">&bull;</td><td valign="top" style="padding:8px 0 0;font:16px/23px Arial,Helvetica,sans-serif;color:#0F3154;text-align:left;"><strong>${title}</strong> ${text}</td></tr>`;
  return `
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F5F7FA" style="background:#F5F7FA;margin:0;">
  <tr>
    <td align="center" style="padding:16px 10px;">
      <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:600px;background:#ffffff;border-radius:14px;text-align:left;table-layout:fixed;font-family:Arial,Helvetica,sans-serif;">
        <tr>
          <td style="padding:0;">
            <a href="${url}" target="_blank" style="text-decoration:none;"><img src="${heroUrl}" width="600" alt="You're live on Soccer Near Me." style="border:0;width:100%;max-width:600px;height:auto;display:block;border-radius:14px 14px 0 0;color:#0F3154;font:bold 24px Arial,Helvetica,sans-serif;" /></a>
          </td>
        </tr>
        <tr>
          <td style="padding:24px 6% 0;font:16px/24px Arial,Helvetica,sans-serif;color:#23364A;overflow-wrap:anywhere;">
            <p style="margin:0 0 16px;">Hi ${hi},</p>
            <p style="margin:0;">${intro}</p>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 6% 0;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F5F7FA" style="background:#F5F7FA;border-left:3px solid #DC373E;border-radius:6px;">
              <tr><td style="padding:15px 17px 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr><td colspan="2" style="font:bold 17px/23px Arial,Helvetica,sans-serif;color:#0F3154;">Help families find you.</td></tr>${tip("Add photos and videos.", "They make your page stand out.")}${tip("Post updates.", "New posts help people find you on Google.")}${tip("Share your link in our Facebook groups.", "Add a sentence about what you offer.")}
                </table>
              </td></tr>
            </table>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:24px 6%;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
              <tr>
                <td align="center" bgcolor="#0F3154" style="background-color:#0F3154;border-radius:30px;mso-padding-alt:15px 32px;">
                  <a href="${url}" target="_blank" style="display:inline-block;padding:15px 32px;font:bold 16px/20px Arial,Helvetica,sans-serif;color:#ffffff;text-decoration:none;border-radius:30px;"><span style="color:#ffffff;">View my listing</span></a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td>
  </tr>
</table>`;
}

/**
 * The welcome an owner gets when Neil signs their listing off.
 *
 * Listings go live the moment they are submitted, so this is not "you have
 * been approved" -- it is the first time a real person has said hello, and the
 * moment to tell them what to do next. Sent by hand from the admin, never
 * automatically, which is why it can say their listing has been looked at.
 *
 * Greets by first name off the account, because the contact-name column only
 * exists on some listing types -- clubs and trainers have none at all.
 */
export async function notifyListingWelcome(
  type: string,
  listingName: string,
  slug: string,
  owner: { name: string; email: string },
) {
  if (!resend || !owner?.email) return false;

  const label = TYPE_LABELS[type] || type;
  const listingUrl = `https://www.soccer-near-me.com/${typeToPath(type)}/${slug}`;
  const first = (owner.name || "").trim().split(/\s+/)[0] || "there";

  try {
    await resend.emails.send({
      from: "Soccer Near Me <notifications@soccer-near-me.com>",
      to: [owner.email],
      bcc: [NOTIFY_EMAIL],
      replyTo: NOTIFY_EMAIL,
      subject: `${listingName} is live on Soccer Near Me`,
      html: listingWelcomeHtml({ first, listingName, label, listingUrl }),
    });
    return true;
  } catch (err) {
    console.error("Failed to send listing welcome email:", err);
    return false;
  }
}
