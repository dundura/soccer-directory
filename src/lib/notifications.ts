import { Resend } from "resend";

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

export async function notifyListingFeatured(type: string, listingName: string, slug: string, ownerEmail: string) {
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
  } catch (err) {
    console.error("Failed to send featured notification email:", err);
  }
}

/** The welcome in the same look as the coach onboarding emails: navy header, orange rule, tips card, orange button. */
export function listingWelcomeHtml({ first, listingName, label, listingUrl, past = false }: { first: string; listingName: string; label: string; listingUrl: string; past?: boolean }) {
  const tip = (n: number, title: string, text: string) => `
    <tr>
      <td width="40" valign="top" style="padding:0 0 18px;"><div style="width:30px;height:30px;line-height:30px;border-radius:15px;background:#F97316;color:#ffffff;font-weight:800;font-size:15px;text-align:center;">${n}</div></td>
      <td valign="top" style="padding:3px 0 18px;font-size:15px;line-height:1.55;color:#0F3154;"><strong>${title}</strong><br/>${text}</td>
    </tr>`;
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f1f5f9;margin:0;">
  <tr>
    <td align="center" style="padding:28px 12px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" align="center" style="max-width:600px;width:100%;font-family:Arial,Helvetica,sans-serif;">
        <tr>
          <td bgcolor="#1e3a8a" style="background:#1e3a8a;background-color:#1e3a8a;background-image:linear-gradient(135deg,#1e3a8a,#2563eb);border-radius:16px 16px 0 0;padding:30px 36px;text-align:center;">
            <div style="color:#bfdbfe;font-size:11px;font-weight:bold;letter-spacing:3px;margin-bottom:10px;">SOCCER NEAR ME</div>
            <div style="color:#ffffff;font-size:26px;font-weight:800;line-height:1.25;">${past ? "Thanks for being on Soccer Near Me" : "You're live on Soccer Near Me"}</div>
          </td>
        </tr>
        <tr>
          <td style="background:#ffffff;border-top:5px solid #F97316;padding:30px 36px 8px;font-size:16px;line-height:1.65;color:#334155;">
            <p style="margin:0 0 14px;">Hi ${first},</p>
            <p style="margin:0 0 22px;">${past ? `Thanks for being on Soccer Near Me with <strong>${listingName}</strong>. Here are three quick ways to get more families to your listing.` : `Thanks for listing <strong>${listingName}</strong>. It's live on the site now.`}</p>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 26px;">
              <tr>
                <td align="center" bgcolor="#F97316" style="background-color:#F97316;border-radius:28px;">
                  <a href="${listingUrl}" target="_blank" style="display:block;padding:15px 38px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:28px;"><span style="color:#ffffff;">View your ${label.toLowerCase()}</span></a>
                </td>
              </tr>
            </table>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#F5F8FB;border-left:4px solid #DC373E;border-radius:4px;">
              <tr><td style="padding:20px 22px 4px;">
                <div style="font-size:12px;font-weight:bold;color:#64748b;letter-spacing:2px;margin:0 0 16px;">GET THE MOST OUT OF YOUR LISTING</div>
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
                  ${tip(1, "Add photos and videos.", "They get far more views.")}
                  ${tip(2, "Post often.", "Share news and updates on your listing. New posts help you show up on Google.")}
                  ${tip(3, "Share it in our Facebook groups.", "Post your listing link with a short description.")}
                </table>
              </td></tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="background:#ffffff;border-radius:0 0 16px 16px;padding:18px 36px 32px;font-size:16px;line-height:1.65;color:#334155;">
            <p style="margin:0 0 18px;">If you have any questions, just reply to this email.</p>
            <p style="margin:0;">The Soccer Near Me Team</p>
          </td>
        </tr>
      </table>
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
