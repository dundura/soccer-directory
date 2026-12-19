"use client";

import { useCallback, useState } from "react";
import type { ListingType } from "@/lib/types";
import { ImageUpload } from "@/components/image-upload";
import { RichTextEditor } from "@/components/rich-text-editor";
import { CharCount } from "@/components/char-count";
import { GuestEventsEditor } from "@/components/mgp/guest-events-editor";
import { validateEvents } from "@/lib/guest-events-shared";
import { checkOptionalHttpUrl } from "@/lib/safe-url";
import { LISTING_DESCRIPTION_MAX, LISTING_TITLE_MAX, plainTextLength } from "@/lib/listing-text";

// ── Constants ──────────────────────────────────────────────────

const DEFAULT_HERO_IMAGE = "https://media.anytime-soccer.com/wp-content/uploads/2026/02/news_soccer08_16-9-ratio.webp";
const DEFAULT_SIDEBAR_IMAGE = "https://media.anytime-soccer.com/wp-content/uploads/2026/01/idf.webp";

const TYPE_DEFAULT_IMAGES: Partial<Record<ListingType, { hero: string; sidebar: string }>> = {
  instagrampage: {
    hero: "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/1772852257695-7gb8x6.jpg",
    sidebar: "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/1772852496287-yoq2c2.jpg",
  },
  tiktokpage: {
    hero: "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/1772852080922-k37zwx.png",
    sidebar: "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/1772852025436-kdk49t.jpg",
  },
};

function getDefaultImages(type: ListingType) {
  const td = TYPE_DEFAULT_IMAGES[type];
  // Guest play: the listing image starts empty; the page shows the standard MyGuestPlayers image.
  return { hero: td?.hero || DEFAULT_HERO_IMAGE, sidebar: type === "guest" ? "" : td?.sidebar || DEFAULT_SIDEBAR_IMAGE };
}

const US_STATES = [
  "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut",
  "Delaware", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa",
  "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan",
  "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire",
  "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio",
  "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota",
  "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia",
  "Wisconsin", "Wyoming", "Washington D.C.", "International",
];

const COUNTRIES = [
  "United States", "Afghanistan", "Albania", "Algeria", "Andorra", "Angola",
  "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan",
  "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize",
  "Benin", "Bhutan", "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil",
  "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia",
  "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China",
  "Colombia", "Comoros", "Congo", "Costa Rica", "Croatia", "Cuba", "Cyprus",
  "Czech Republic", "Denmark", "Djibouti", "Dominica", "Dominican Republic",
  "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia",
  "Eswatini", "Ethiopia", "Fiji", "Finland", "France", "Gabon", "Gambia", "Georgia",
  "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau",
  "Guyana", "Haiti", "Honduras", "Hungary", "Iceland", "India", "Indonesia", "Iran",
  "Iraq", "Ireland", "Israel", "Italy", "Jamaica", "Japan", "Jordan", "Kazakhstan",
  "Kenya", "Kiribati", "Korea North", "Korea South", "Kosovo", "Kuwait", "Kyrgyzstan",
  "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein",
  "Lithuania", "Luxembourg", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali",
  "Malta", "Marshall Islands", "Mauritania", "Mauritius", "Mexico", "Micronesia",
  "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar",
  "Namibia", "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger",
  "Nigeria", "North Macedonia", "Norway", "Oman", "Pakistan", "Palau", "Palestine",
  "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal",
  "Qatar", "Romania", "Russia", "Rwanda", "Saint Kitts and Nevis", "Saint Lucia",
  "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Sao Tome and Principe",
  "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore",
  "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Sudan",
  "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland", "Syria", "Taiwan",
  "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo", "Tonga",
  "Trinidad and Tobago", "Tunisia", "Turkey", "Turkmenistan", "Tuvalu", "Uganda",
  "Ukraine", "United Arab Emirates", "United Kingdom", "Uruguay", "Uzbekistan",
  "Vanuatu", "Vatican City", "Venezuela", "Vietnam", "Yemen", "Zambia", "Zimbabwe",
];

const AGE_GROUPS = ["All", "U7", "U8", "U9", "U10", "U11", "U12", "U13", "U14", "U15", "U16", "U17", "U18", "U19"];

const SOCCER_POSITIONS = [
  "All Positions", "Goalkeeper", "Right Back", "Left Back", "Center Back",
  "Defensive Midfielder", "Central Midfielder", "Attacking Midfielder",
  "Right Winger", "Left Winger", "Striker", "Forward",
];

const DEFAULT_DESCRIPTIONS: Record<ListingType, string> = {
  club: "We are a youth soccer club committed to developing players of all levels. Our experienced coaching staff focuses on technical skills, tactical awareness, and a love for the game.",
  team: "Our team competes at a competitive level and we're looking for dedicated players who want to improve and compete. Join us for a great season!",
  trainer: "I am a certified soccer trainer with years of experience developing players of all ages. My sessions focus on technical skills, game IQ, and building confidence on the ball.",
  camp: "Join us for an exciting soccer camp experience! Players will enjoy skill-building sessions, small-sided games, and a fun environment designed to help every player improve.",
  guest: "We're looking for guest players to join our team for an upcoming tournament. This is a great opportunity to compete at a high level and showcase your skills.",
  tournament: "Join teams from across the region for this exciting tournament. Competitive divisions, professional fields, and great competition for all age groups.",
  futsal: "Our futsal team competes in a fast-paced indoor environment that develops quick thinking, close control, and sharp passing. All skill levels welcome.",
  trip: "Join us for an unforgettable international soccer experience! Players will train with local coaches, compete against international teams, and immerse themselves in a new soccer culture.",
  marketplace: "Quality soccer equipment available for purchase. Great condition and ready for the next player!",
  equipment: "Quality soccer equipment available for purchase. Great condition and ready for the next player!",
  gear: "Quality soccer gear available for purchase. Great condition and ready for the next player!",
  books: "Quality soccer equipment available for purchase. Great condition and ready for the next player!",
  soccerbook: "A soccer book for players, coaches, or parents. Share your knowledge and help others grow in the game.",
  photovideo: "Professional photography and videography services for soccer teams, players, and events.",
  showcase: "Join us for a competitive college showcase event! Get exposure in front of college coaches and recruiters.",
  player: "A dedicated soccer player looking for new opportunities to compete and grow. Open to guest play, tryouts, and showcase events.",
  podcast: "A soccer podcast covering youth development, coaching insights, and the beautiful game.",
  fbgroup: "A Facebook group for soccer families to connect, share information, and support each other.",
  instagrampage: "An Instagram page dedicated to soccer content.",
  tiktokpage: "A TikTok page dedicated to soccer content.",
  service: "A soccer-related product or service available for players, coaches, and families.",
  tryout: "Add your tryout to be discovered by local players and families.",
  trainingapp: "A soccer training app to help players, coaches, and families improve their game.",
  ebook: "A free soccer ebook for players, coaches, or parents.",
  giveaway: "A free soccer giveaway for the community.",
  blog: "A soccer blog covering youth development, coaching insights, and the beautiful game.",
  youtube: "A soccer YouTube channel covering skills tutorials, match analysis, coaching tips, and the beautiful game.",
  specialevent: "Add your special event to be discovered by local players and families.",
  recruiter: "I am a college recruiting advisor helping student-athletes navigate the college soccer recruiting process, from building highlight reels to communicating with coaches.",
  fundraiser: "Help our team reach its fundraising goal! Every donation makes a difference and supports our players.",
  scrimmage: "We're looking for teams to scrimmage in our area. Contact us to set up a friendly match!",
  consultant: "I am a soccer performance specialist offering expert consulting in biomechanics, injury prevention, sports science, and athlete development for elite soccer players.",
};

// ── Field definitions ──────────────────────────────────────────

type FieldDef = {
  name: string;
  label: string;
  required?: boolean;
  type?: string;
  options?: string[];
  max?: number;
  /** Character limit with a live counter (visible text for rich text). */
  maxChars?: number;
  editOnly?: boolean;
  /** One-line help shown under the field. */
  hint?: string;
};

const FIELDS: Record<ListingType, FieldDef[]> = {
  club: [
    { name: "name", label: "Club Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "level", label: "Level", required: true, options: ["MLS Next Pro Pathway", "MLS NEXT", "MLS NEXT 2", "Girls Academy", "ECNL", "ECNL Regional League (ECRL)", "Elite 64", "USL Academy", "Aspire", "NPL", "USYS National League", "DPL", "EDP", "SCCL", "State League", "Regional League", "Club Travel", "Rec Select", "Recreational / Grassroots", "Other"] },
    { name: "league", label: "League Name" },
    { name: "leagueUrl", label: "League Website URL" },
    { name: "ageGroups", label: "Age", required: true, type: "age-multi" },
    { name: "gender", label: "Gender", required: true, options: ["Boys & Girls", "Boys", "Girls"] },
    { name: "teamCount", label: "Number of Teams", type: "number" },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "website", label: "Website" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_announcement", label: "Special Announcements (up to 3)", type: "heading" },
    { name: "announcementHeading", label: "Announcement 1 — Heading (default: Special Announcement)" },
    { name: "announcementText", label: "Announcement 1 — Text", type: "textarea" },
    { name: "announcementImage", label: "Announcement 1 — Image", type: "image" },
    { name: "announcementCta", label: "Announcement 1 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl", label: "Announcement 1 — Button Link URL" },
    { name: "announcementHeading2", label: "Announcement 2 — Heading" },
    { name: "announcementText2", label: "Announcement 2 — Text", type: "textarea" },
    { name: "announcementImage2", label: "Announcement 2 — Image", type: "image" },
    { name: "announcementCta2", label: "Announcement 2 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl2", label: "Announcement 2 — Button Link URL" },
    { name: "announcementHeading3", label: "Announcement 3 — Heading" },
    { name: "announcementText3", label: "Announcement 3 — Text", type: "textarea" },
    { name: "announcementImage3", label: "Announcement 3 — Image", type: "image" },
    { name: "announcementCta3", label: "Announcement 3 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl3", label: "Announcement 3 — Button Link URL" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "useDirectoryArt", label: "Use Soccer Near Me artwork for missing photos or logos", type: "checkbox" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "address", label: "Practice Address" },
    { name: "practiceSchedule", label: "Practice Days", type: "schedule" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "hideVideo", label: "Hide the video on my profile (no video is shown, not even the Anytime Soccer Training one)", type: "checkbox" },
    { name: "_media", label: "Media Coverage", type: "heading" },
    { name: "mediaLinks", label: "Media Links (up to 5 URLs)", type: "media-links" },
    { name: "_positions", label: "Open Positions (Staff / Coaches)", type: "heading" },
    { name: "openPositions", label: "Open Positions", type: "open-positions" },
    { name: "_scholarships", label: "Scholarships & Guest Players", type: "heading" },
    { name: "scholarshipsAvailable", label: "Scholarships Available?", options: ["", "Yes", "No"] },
    { name: "guestPlayersWelcomed", label: "Guest Players Welcomed?", options: ["", "Yes", "No"] },
    { name: "_fundraiser", label: "Fundraiser", type: "heading" },
    { name: "fundraiserSlug", label: "Fundraiser URL Slug (links Donate button to /fundraiser/your-slug)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-club-name)", editOnly: true },
  ],
  team: [
    { name: "name", label: "Team Name", required: true },
    { name: "clubName", label: "Club Name" },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "level", label: "Level", required: true, options: ["MLS Next Pro Pathway", "MLS NEXT", "MLS NEXT 2", "Girls Academy", "ECNL", "ECNL Regional League (ECRL)", "Elite 64", "USL Academy", "Aspire", "NPL", "USYS National League", "DPL", "EDP", "SCCL", "State League", "Regional League", "Club Travel", "Rec Select", "Recreational / Grassroots", "Other"] },
    { name: "ageGroup", label: "Age Group", required: true, type: "age-select" },
    { name: "gender", label: "Gender", required: true, options: ["Boys", "Girls", "Coed"] },
    { name: "coach", label: "Head Coach", required: true },
    { name: "lookingForPlayers", label: "Looking for Players?", options: ["true", "false"] },
    { name: "guestPlayersWelcome", label: "Guest Players Welcomed?", options: ["true", "false"] },
    { name: "positionsNeeded", label: "Positions Needed", type: "positions" },
    { name: "season", label: "Season", required: true, options: ["2025-2026", "2026-2027", "Year-Round"] },
    { name: "description", label: "Description", type: "richtext" },
    { name: "_events", label: "Upcoming Events", type: "heading" },
    { name: "events", label: "Events (up to 5)", type: "events" },
    { name: "_tournaments", label: "Annual Tournaments", type: "heading" },
    { name: "annualTournaments", label: "Tournaments (up to 10)", type: "tournament-list" },
    { name: "phone", label: "Phone" },
    { name: "_announcement", label: "Special Announcements (up to 3)", type: "heading" },
    { name: "announcementHeading", label: "Announcement 1 — Heading (default: Special Announcement)" },
    { name: "announcementText", label: "Announcement 1 — Text", type: "textarea" },
    { name: "announcementImage", label: "Announcement 1 — Image", type: "image" },
    { name: "announcementCta", label: "Announcement 1 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl", label: "Announcement 1 — Button Link URL" },
    { name: "announcementHeading2", label: "Announcement 2 — Heading" },
    { name: "announcementText2", label: "Announcement 2 — Text", type: "textarea" },
    { name: "announcementImage2", label: "Announcement 2 — Image", type: "image" },
    { name: "announcementCta2", label: "Announcement 2 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl2", label: "Announcement 2 — Button Link URL" },
    { name: "announcementHeading3", label: "Announcement 3 — Heading" },
    { name: "announcementText3", label: "Announcement 3 — Text", type: "textarea" },
    { name: "announcementImage3", label: "Announcement 3 — Image", type: "image" },
    { name: "announcementCta3", label: "Announcement 3 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl3", label: "Announcement 3 — Button Link URL" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "useDirectoryArt", label: "Use Soccer Near Me artwork for missing photos or logos", type: "checkbox" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "address", label: "Practice Address" },
    { name: "practiceSchedule", label: "Practice Days", type: "schedule" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "hideVideo", label: "Hide the video on my profile (no video is shown, not even the Anytime Soccer Training one)", type: "checkbox" },
    { name: "_media", label: "Media Coverage", type: "heading" },
    { name: "mediaLinks", label: "Media Links (up to 5 URLs)", type: "media-links" },
    { name: "_scholarships", label: "Scholarships & Guest Players", type: "heading" },
    { name: "scholarshipsAvailable", label: "Scholarships Available?", options: ["", "Yes", "No"] },
    { name: "guestPlayersWelcomed", label: "Guest Players Welcomed?", options: ["", "Yes", "No"] },
    { name: "_fundraiser", label: "Fundraiser", type: "heading" },
    { name: "fundraiserSlug", label: "Fundraiser URL Slug (links Donate button to /fundraiser/your-slug)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-team-name)", editOnly: true },
  ],
  trainer: [
    { name: "name", label: "Your Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "specialty", label: "Specialty", required: true, options: ["Shooting & Finishing", "Technical Skills", "Goalkeeping", "Speed & Agility", "Tactical Development", "Position-Specific", "Mental Training", "General"] },
    { name: "experience", label: "Experience (e.g. 10+ years)", required: true, type: "richtext" },
    { name: "credentials", label: "Credentials / Licenses", required: true, type: "richtext" },
    { name: "priceRange", label: "Price Range (e.g. $60-80/session)", required: true },
    { name: "serviceArea", label: "Service Area", required: true },
    { name: "description", label: "Description", type: "richtext" },
    { name: "website", label: "Website" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "address", label: "Training Location Address" },
    { name: "practiceSchedule", label: "Availability", type: "schedule" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-trainer-name)", editOnly: true },
  ],
  recruiter: [
    { name: "name", label: "Advisor Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "specialty", label: "Recruiting Specialty", options: ["NCAA Division I", "NCAA Division II", "NCAA Division III", "NAIA", "NJCAA / JUCO", "International", "General"] },
    { name: "experience", label: "Experience (e.g. 10+ years, 200+ placements)", type: "richtext" },
    { name: "credentials", label: "Credentials / Certifications", type: "richtext" },
    { name: "priceRange", label: "Price Range (e.g. $500-2000)" },
    { name: "description", label: "Description", type: "richtext" },
    { name: "website", label: "Website" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "address", label: "Office Address" },
    { name: "practiceSchedule", label: "Availability", type: "schedule" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-recruiter-name)", editOnly: true },
  ],
  camp: [
    { name: "name", label: "Camp Name", required: true },
    { name: "organizerName", label: "Organizer Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "campType", label: "Camp Type", required: true, options: ["Elite ID Camp", "Player ID Camp", "Recreational Camp", "Position-Specific Clinic", "College Showcase", "Specialty Clinic", "Day Camp"] },
    { name: "ageRange", label: "Age Range", required: true, type: "age-multi" },
    { name: "dates", label: "Dates (e.g. June 15-18, 2026)", required: true },
    { name: "price", label: "Price (e.g. $299)", required: true },
    { name: "gender", label: "Gender", required: true, options: ["Boys & Girls", "Boys", "Girls"] },
    { name: "location", label: "Location / Venue" },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "registrationUrl", label: "Registration URL" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_announcement", label: "Special Announcements (up to 3)", type: "heading" },
    { name: "announcementHeading", label: "Announcement 1 — Heading (default: Special Announcement)" },
    { name: "announcementText", label: "Announcement 1 — Text", type: "textarea" },
    { name: "announcementImage", label: "Announcement 1 — Image", type: "image" },
    { name: "announcementCta", label: "Announcement 1 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl", label: "Announcement 1 — Button Link URL" },
    { name: "announcementHeading2", label: "Announcement 2 — Heading" },
    { name: "announcementText2", label: "Announcement 2 — Text", type: "textarea" },
    { name: "announcementImage2", label: "Announcement 2 — Image", type: "image" },
    { name: "announcementCta2", label: "Announcement 2 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl2", label: "Announcement 2 — Button Link URL" },
    { name: "announcementHeading3", label: "Announcement 3 — Heading" },
    { name: "announcementText3", label: "Announcement 3 — Text", type: "textarea" },
    { name: "announcementImage3", label: "Announcement 3 — Image", type: "image" },
    { name: "announcementCta3", label: "Announcement 3 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl3", label: "Announcement 3 — Button Link URL" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-camp-name)", editOnly: true },
  ],
  guest: [
    { name: "teamName", label: "Team Name", required: true, maxChars: LISTING_TITLE_MAX },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "level", label: "Level", required: true, options: ["MLS Next Pro Pathway", "MLS NEXT", "MLS NEXT 2", "Girls Academy", "ECNL", "ECNL Regional League (ECRL)", "Elite 64", "USL Academy", "Aspire", "NPL", "USYS National League", "DPL", "EDP", "SCCL", "State League", "Regional League", "Club Travel", "Rec Select", "Recreational / Grassroots", "Other"] },
    // Event name, dates, age group, gender and positions live on each row of Events.
    { name: "events", label: "Guest Play Events", type: "guest-events" },
    { name: "contactEmail", label: "Contact Email", required: true, type: "email" },
    { name: "originalPostUrl", label: "Facebook or original post link (optional, https://...)", type: "url", hint: "Posted this in a Facebook group? Paste the link so parents can see it." },
    { name: "description", label: "Description", type: "richtext", maxChars: LISTING_DESCRIPTION_MAX },
    { name: "teamPhoto", label: "Listing image (optional)", type: "image", hint: "Shown in the header of your listing. Leave empty for no image." },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Logo", type: "heading" },
    { name: "logo", label: "Team or club logo (optional)", type: "image" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-team-name)", editOnly: true },
  ],
  tournament: [
    { name: "name", label: "Tournament Name", required: true },
    { name: "organizer", label: "Organizer", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "dates", label: "Dates (e.g. March 15-17, 2026)", required: true },
    { name: "ageGroups", label: "Age", required: true, type: "age-multi" },
    { name: "gender", label: "Gender", required: true, options: ["Boys & Girls", "Boys", "Girls"] },
    { name: "level", label: "Level", required: true, options: ["Recreational", "Competitive", "ECNL", "MLS Next", "Open", "Other"] },
    { name: "entryFee", label: "Entry Fee (e.g. $750/team)", required: true },
    { name: "format", label: "Format", required: true, options: ["7v7", "9v9", "11v11", "Mixed"] },
    { name: "region", label: "Region", required: true, options: ["US", "International"] },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "registrationUrl", label: "Registration URL" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-tournament-name)", editOnly: true },
  ],
  futsal: [
    { name: "name", label: "Team Name", required: true },
    { name: "clubName", label: "Club Name" },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "level", label: "Level", required: true, options: ["Recreational", "Competitive", "Premier", "Semi-Pro", "Other"] },
    { name: "ageGroup", label: "Age Group", required: true, type: "age-select" },
    { name: "gender", label: "Gender", required: true, options: ["Boys", "Girls", "Coed", "Men", "Women"] },
    { name: "coach", label: "Head Coach", required: true },
    { name: "lookingForPlayers", label: "Looking for Players?", options: ["true", "false"] },
    { name: "positionsNeeded", label: "Positions Needed", type: "positions" },
    { name: "season", label: "Season", required: true, options: ["2025-2026", "2026-2027", "Year-Round"] },
    { name: "format", label: "Format", required: true, options: ["5v5", "6v6", "4v4"] },
    { name: "description", label: "Description", type: "richtext" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "address", label: "Practice Address" },
    { name: "practiceSchedule", label: "Practice Days", type: "schedule" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-futsal-team)", editOnly: true },
  ],
  trip: [
    { name: "tripName", label: "Trip Name", required: true },
    { name: "organizer", label: "Organizer / Company", required: true },
    { name: "destination", label: "Destination (e.g. Barcelona, Spain)", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State (if US-based organizer)" },
    { name: "dates", label: "Travel Dates", required: true },
    { name: "ageGroup", label: "Age Group", required: true, type: "age-select" },
    { name: "gender", label: "Gender", required: true, options: ["Boys", "Girls", "Coed"] },
    { name: "level", label: "Level", required: true, options: ["Recreational", "Competitive", "Elite", "All Levels"] },
    { name: "price", label: "Price (e.g. $3,500/player)" },
    { name: "spotsAvailable", label: "Spots Available" },
    { name: "contactEmail", label: "Contact Email", required: true, type: "email" },
    { name: "description", label: "Description", type: "richtext" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Featured Video URL (YouTube/Vimeo)" },
    { name: "_extraVideos", label: "Extra Videos (up to 6)", type: "heading" },
    { name: "extraVideos", label: "Extra Videos", type: "extra-videos", max: 6 },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_staff", label: "Meet Our Staff (up to 3)", type: "heading" },
    { name: "staffMembers", label: "Staff Members", type: "staff-members", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-trip-name)", editOnly: true },
  ],
  marketplace: [
    { name: "name", label: "Item Name", required: true },
    { name: "category", label: "Category", required: true, options: ["Equipment"] },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "price", label: "Price (e.g. $25)", required: true },
    { name: "condition", label: "Condition", required: true, options: ["New", "Like New", "Used"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "contactEmail", label: "Contact Email", required: true, type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_profile", label: "Photos", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Main Photo", type: "image" },
    { name: "photos", label: "Additional Photos (up to 5 URLs)", type: "photos" },
    { name: "_videos", label: "Videos (up to 6)", type: "heading" },
    { name: "videoUrl", label: "Featured Video URL (YouTube or Vimeo)", type: "url" },
    { name: "extraVideos", label: "Extra Videos", type: "extra-videos", max: 5 },
    { name: "_offers", label: "Special Offer", type: "heading" },
    { name: "announcementHeading", label: "Offer Heading" },
    { name: "announcementText", label: "Offer Description" },
    { name: "announcementImage", label: "Offer Image URL", type: "image" },
    { name: "announcementCtaUrl", label: "Offer Link URL" },
    { name: "announcementCta", label: "Offer Button Text (e.g. Shop Now →)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-item-name)", editOnly: true },
  ],
  equipment: [
    { name: "name", label: "Item Name", required: true },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "price", label: "Price (e.g. $25)", required: true },
    { name: "condition", label: "Condition", required: true, options: ["New", "Like New", "Used"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "contactEmail", label: "Contact Email", required: true, type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_profile", label: "Photos", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Main Photo", type: "image" },
    { name: "photos", label: "Additional Photos (up to 5 URLs)", type: "photos" },
    { name: "_videos", label: "Videos (up to 6)", type: "heading" },
    { name: "videoUrl", label: "Featured Video URL (YouTube or Vimeo)", type: "url" },
    { name: "extraVideos", label: "Extra Videos", type: "extra-videos", max: 5 },
    { name: "_offers", label: "Special Offer", type: "heading" },
    { name: "announcementHeading", label: "Offer Heading" },
    { name: "announcementText", label: "Offer Description" },
    { name: "announcementImage", label: "Offer Image URL", type: "image" },
    { name: "announcementCtaUrl", label: "Offer Link URL" },
    { name: "announcementCta", label: "Offer Button Text (e.g. Shop Now →)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-item-name)", editOnly: true },
  ],
  gear: [
    { name: "name", label: "Item Name", required: true },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "price", label: "Price (e.g. $25)", required: true },
    { name: "condition", label: "Condition", required: true, options: ["New", "Like New", "Used"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "contactEmail", label: "Contact Email", required: true, type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_profile", label: "Photos", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Product Photo (sidebar)", type: "image" },
    { name: "previewImage", label: "Banner Image (optional)", type: "image" },
    { name: "photos", label: "Additional Photos (up to 5 URLs)", type: "photos" },
    { name: "_videos", label: "Videos (up to 6)", type: "heading" },
    { name: "videoUrl", label: "Featured Video URL (YouTube or Vimeo)", type: "url" },
    { name: "extraVideos", label: "Extra Videos", type: "extra-videos", max: 5 },
    { name: "_offers", label: "Special Offer", type: "heading" },
    { name: "announcementHeading", label: "Offer Heading" },
    { name: "announcementText", label: "Offer Description" },
    { name: "announcementImage", label: "Offer Image URL", type: "image" },
    { name: "announcementCtaUrl", label: "Offer Link URL" },
    { name: "announcementCta", label: "Offer Button Text (e.g. Shop Now →)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-item-name)", editOnly: true },
  ],
  books: [
    { name: "name", label: "Item Name", required: true },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "aboutAuthor", label: "About the Author (optional)", type: "richtext" },
    { name: "price", label: "Price (e.g. $25)", required: true },
    { name: "condition", label: "Condition", required: true, options: ["New", "Like New", "Used"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "contactEmail", label: "Contact Email", required: true, type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_profile", label: "Photos", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Main Photo", type: "image" },
    { name: "photos", label: "Additional Photos (up to 5 URLs)", type: "photos" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-book-title)", editOnly: true },
  ],
  showcase: [
    { name: "name", label: "Showcase Name", required: true },
    { name: "organizerName", label: "Organizer Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "ageRange", label: "Age Range", required: true, type: "age-multi" },
    { name: "dates", label: "Dates (e.g. June 15-18, 2026)", required: true },
    { name: "price", label: "Price (e.g. $299)", required: true },
    { name: "gender", label: "Gender", required: true, options: ["Boys & Girls", "Boys", "Girls"] },
    { name: "location", label: "Location / Venue" },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "registrationUrl", label: "Registration URL" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-showcase-name)", editOnly: true },
  ],
  player: [
    { name: "playerName", label: "Player Name", required: true },
    { name: "position", label: "Positions (up to 2)", required: true, type: "player-positions" },
    { name: "birthMonth", label: "Birth Month", options: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] },
    { name: "birthYear", label: "Birth Year", required: true, options: ["2006", "2007", "2008", "2009", "2010", "2011", "2012", "2013", "2014", "2015", "2016", "2017", "2018", "2019"] },
    { name: "gender", label: "Gender", required: true, options: ["Boys", "Girls"] },
    { name: "league", label: "Level", options: ["Rec", "Competitive", "Elite (ECNL, MLS NEXT, GA etc.)"] },
    { name: "_location", label: "Location & Details", type: "heading" },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "description", label: "About the Player", type: "richtext" },
    { name: "contactEmail", label: "Parent/Guardian Contact Email", required: true, type: "email" },
    { name: "_opportunities", label: "Opportunities", type: "heading" },
    { name: "availableForGuestPlay", label: "Open to Guest Play?", options: ["false", "true"] },
    { name: "lookingForTeam", label: "Available for Tryouts?", options: ["false", "true"] },
    { name: "contactAvailable", label: "Accepting messages? (No = the Contact parent/guardian button is greyed out)", options: ["true", "false"] },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube / Highlight Reel URL" },
    { name: "_profile", label: "Player Photo", type: "heading" },
    { name: "teamPhoto", label: "Player Photo", type: "image" },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-player-name)", editOnly: true },
  ],
  podcast: [
    { name: "name", label: "Podcast Name", required: true },
    { name: "hostName", label: "Host Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "category", label: "Category", required: true, options: ["Youth Soccer", "Coaching", "Player Development", "College Recruiting", "Professional Soccer", "Soccer Culture", "Training & Fitness", "Other"] },
    { name: "description", label: "About the Podcast", required: true, type: "richtext" },
    { name: "website", label: "Website" },
    { name: "rssFeedUrl", label: "RSS Feed URL (for all episodes)" },
    { name: "followUrl", label: "Follow / Subscribe Link (e.g. Apple Podcasts, Spotify)" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_host", label: "Meet the Host", type: "heading" },
    { name: "hostHeading", label: "Section Title (default: Meet the Host)" },
    { name: "hostImage", label: "Host Photo", type: "image" },
    { name: "hostBio", label: "Host Bio", type: "textarea" },
    { name: "_episodes", label: "Top Episodes", type: "heading" },
    { name: "topEpisodes", label: "Top Episodes (up to 10)", type: "top-episodes" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (shown on sidebar & when sharing)", type: "image" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Cover Art / Sidebar Image (fallback)", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Episode Video 1 (YouTube/Vimeo)" },
    { name: "videoUrl2", label: "Episode Video 2 (YouTube/Vimeo)" },
    { name: "videoUrl3", label: "Episode Video 3 (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-podcast-name)", editOnly: true },
  ],
  blog: [
    { name: "name", label: "Blog Name", required: true },
    { name: "authorName", label: "Author Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "category", label: "Category", required: true, options: ["Youth Soccer", "Coaching", "Player Development", "College Recruiting", "Professional Soccer", "Soccer Culture", "Training & Fitness", "Soccer Parenting", "Other"] },
    { name: "description", label: "About the Blog", required: true, type: "richtext" },
    { name: "website", label: "Blog URL" },
    { name: "rssFeedUrl", label: "RSS Feed URL" },
    { name: "subscribeUrl", label: "Subscribe / Newsletter Link" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_author", label: "About the Author", type: "heading" },
    { name: "authorHeading", label: "Section Title (default: About the Author)" },
    { name: "authorImage", label: "Author Photo", type: "image" },
    { name: "authorBio", label: "Author Bio", type: "textarea" },
    { name: "_posts", label: "Featured Posts", type: "heading" },
    { name: "featuredPosts", label: "Featured Posts (up to 10)", type: "top-episodes" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Blog Logo / Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video 1 (YouTube/Vimeo)" },
    { name: "videoUrl2", label: "Video 2 (YouTube/Vimeo)" },
    { name: "videoUrl3", label: "Video 3 (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-blog-name)", editOnly: true },
  ],
  youtube: [
    { name: "name", label: "Channel Name", required: true },
    { name: "creatorName", label: "Creator Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "category", label: "Category", required: true, options: ["Youth Soccer", "Coaching", "Skills & Tutorials", "Match Analysis", "College Recruiting", "Professional Soccer", "Soccer Culture", "Fitness & Training", "Other"] },
    { name: "description", label: "About the Channel", required: true, type: "richtext" },
    { name: "website", label: "Website" },
    { name: "channelUrl", label: "YouTube Channel URL" },
    { name: "subscribeUrl", label: "Subscribe Link" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_creator", label: "Meet the Creator", type: "heading" },
    { name: "creatorHeading", label: "Section Title (default: Meet the Creator)" },
    { name: "creatorImage", label: "Creator Photo", type: "image" },
    { name: "creatorBio", label: "Creator Bio", type: "textarea" },
    { name: "_videos", label: "Featured Videos", type: "heading" },
    { name: "featuredVideos", label: "Featured Videos (up to 5 — first is featured large)", type: "top-episodes", max: 5 },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Channel Art / Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video 1 (YouTube/Vimeo)" },
    { name: "videoUrl2", label: "Video 2 (YouTube/Vimeo)" },
    { name: "videoUrl3", label: "Video 3 (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-channel-name)", editOnly: true },
  ],
  fbgroup: [
    { name: "name", label: "Group Name", required: true },
    { name: "adminName", label: "Admin / Creator Name", required: true },
    { name: "groupUrl", label: "Facebook Group URL", required: true },
    { name: "category", label: "Category", required: true, options: ["Youth Soccer", "Club / Team", "Coaching", "College Recruiting", "Soccer Moms & Dads", "Buy / Sell / Trade", "Regional", "General"] },
    { name: "privacy", label: "Privacy", required: true, options: ["Public", "Private"] },
    { name: "memberCount", label: "Approximate Members" },
    { name: "description", label: "About the Group", type: "richtext" },
    { name: "website", label: "Website" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-group-name)", editOnly: true },
  ],
  instagrampage: [
    { name: "name", label: "Page Name", required: true },
    { name: "ownerName", label: "Owner / Creator Name", required: true },
    { name: "pageUrl", label: "Instagram Page URL", required: true },
    { name: "category", label: "Category", required: true, options: ["Soccer Clubs", "Training Accounts", "Player Profiles", "Brands & Equipment", "News & Commentary", "Community", "General"] },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "followerCount", label: "Approximate Followers" },
    { name: "description", label: "About the Page", type: "richtext" },
    { name: "website", label: "Website" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "tagline", label: "Tagline" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Banner Image", type: "image" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Profile Image", type: "image" },
    { name: "videoUrl", label: "Featured Video (YouTube/Vimeo/Instagram)" },
    { name: "videoUrl2", label: "Video 2" },
    { name: "videoUrl3", label: "Video 3" },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-page-name)", editOnly: true },
  ],
  tiktokpage: [
    { name: "name", label: "Page Name", required: true },
    { name: "ownerName", label: "Owner / Creator Name", required: true },
    { name: "pageUrl", label: "TikTok Page URL", required: true },
    { name: "category", label: "Category", required: true, options: ["Soccer Clubs", "Training Accounts", "Player Profiles", "Brands & Equipment", "News & Commentary", "Community", "General"] },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "followerCount", label: "Approximate Followers" },
    { name: "description", label: "About the Page", type: "richtext" },
    { name: "website", label: "Website" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "tagline", label: "Tagline" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Banner Image", type: "image" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Profile Image", type: "image" },
    { name: "videoUrl", label: "Featured Video (YouTube/Vimeo/TikTok)" },
    { name: "videoUrl2", label: "Video 2" },
    { name: "videoUrl3", label: "Video 3" },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-page-name)", editOnly: true },
  ],
  service: [
    { name: "name", label: "Product / Service Name", required: true },
    { name: "providerName", label: "Provider / Brand Name", required: true },
    { name: "category", label: "Category", required: true, options: ["Training Equipment", "Apparel", "Nutrition", "Technology", "Photography / Video", "Recruiting Service", "Team Management", "Field Rental", "Transportation", "Books", "Other"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "price", label: "Price (e.g. $29.99, From $50, Free)" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "aboutAuthor", label: "About the Author (optional)", type: "richtext" },
    { name: "_links", label: "Links", type: "heading" },
    { name: "website", label: "Website / Purchase Link" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "linkedin", label: "LinkedIn URL" },
    { name: "twitter", label: "X / Twitter URL" },
    { name: "_profile", label: "Images & Video", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Product Image", type: "image" },
    { name: "previewImage", label: "Preview Image (shown when your page is shared on Facebook)", type: "image" },
    { name: "photos", label: "Additional Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video (YouTube/Vimeo)" },
    { name: "_announcement", label: "Special Offers (up to 3)", type: "heading" },
    { name: "announcementHeading", label: "Offer 1 — Heading (default: Special Offer)" },
    { name: "announcementText", label: "Offer 1 — Text", type: "textarea" },
    { name: "announcementImage", label: "Offer 1 — Image", type: "image" },
    { name: "announcementCta", label: "Offer 1 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl", label: "Offer 1 — Button Link URL" },
    { name: "announcementHeading2", label: "Offer 2 — Heading" },
    { name: "announcementText2", label: "Offer 2 — Text", type: "textarea" },
    { name: "announcementImage2", label: "Offer 2 — Image", type: "image" },
    { name: "announcementCta2", label: "Offer 2 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl2", label: "Offer 2 — Button Link URL" },
    { name: "announcementHeading3", label: "Offer 3 — Heading" },
    { name: "announcementText3", label: "Offer 3 — Text", type: "textarea" },
    { name: "announcementImage3", label: "Offer 3 — Image", type: "image" },
    { name: "announcementCta3", label: "Offer 3 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl3", label: "Offer 3 — Button Link URL" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-service-name)", editOnly: true },
  ],
  soccerbook: [
    { name: "name", label: "Book Title", required: true },
    { name: "author", label: "Author Name", required: true },
    { name: "category", label: "Category", required: true, options: ["Soccer Strategy", "Player Development", "Coaching", "Parent Guide", "Biography", "Fiction", "Youth Soccer", "Young Readers", "Other"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "price", label: "Price (e.g. $14.99, Free)" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "aboutAuthor", label: "About the Author", type: "richtext" },
    { name: "authorImage", label: "Author Image", type: "image" },
    { name: "_links", label: "Links", type: "heading" },
    { name: "website", label: "Website / Purchase Link" },
    { name: "link2Label", label: "Link 2 Name" },
    { name: "link2Url", label: "Link 2 URL" },
    { name: "link3Label", label: "Link 3 Name" },
    { name: "link3Url", label: "Link 3 URL" },
    { name: "_media", label: "Media Appearances", type: "heading" },
    { name: "mediaAppearances", label: "Articles, Podcasts & Videos (up to 10 — title + URL)", type: "top-episodes" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sharing)", type: "image" },
    { name: "imageUrl", label: "Book Cover Image", type: "image" },
    { name: "videoUrl", label: "Featured Video URL (YouTube, Vimeo)" },
    { name: "_extraVideos", label: "Extra Videos (up to 6)", type: "heading" },
    { name: "extraVideos", label: "Extra Videos", type: "extra-videos", max: 6 },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-book-title)", editOnly: true },
  ],
  photovideo: [
    { name: "name", label: "Business Name", required: true },
    { name: "providerName", label: "Owner / Contact Name", required: true },
    { name: "category", label: "Category", required: true, options: ["Photography", "Videography", "Photography & Videography", "Drone", "Highlight Reels", "Event Coverage", "Other"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "price", label: "Starting Price (e.g. From $200, Contact for pricing)" },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "aboutAuthor", label: "About the Provider", type: "richtext" },
    { name: "website", label: "Website / Portfolio Link" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_profile", label: "Images & Video", type: "heading" },
    { name: "imageUrl", label: "Main Photo / Logo", type: "image" },
    { name: "videoUrl", label: "Main Video URL (YouTube, Vimeo)" },
    { name: "_extraVideos", label: "Extra Videos (up to 5)", type: "heading" },
    { name: "extraVideos", label: "Extra Videos", type: "extra-videos", max: 5 },
    { name: "photos", label: "Portfolio Photos (up to 5)", type: "photos", max: 5 },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-service-name)", editOnly: true },
  ],
  tryout: [
    { name: "name", label: "Tryout Name", required: true },
    { name: "organizerName", label: "Contact Name", required: true },
    { name: "clubName", label: "Club Name" },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "tryoutType", label: "Tryout Type", required: true, options: ["Open Tryout", "Invite Only", "ID Session", "Combine"] },
    { name: "ageGroup", label: "Age Group", required: true },
    { name: "gender", label: "Gender", required: true, options: ["Boys & Girls", "Boys", "Girls"] },
    { name: "dates", label: "Dates (e.g. March 15-16, 2026)", required: true },
    { name: "time", label: "Time (e.g. 5:00 PM - 7:00 PM)" },
    { name: "location", label: "Location / Venue" },
    { name: "cost", label: "Cost (e.g. $50 or Free)" },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "registrationUrl", label: "Registration URL" },
    { name: "website", label: "Website" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_announcements", label: "Special Announcements (up to 3)", type: "heading" },
    { name: "announcementHeading", label: "Announcement 1 — Heading (default: Special Announcement)" },
    { name: "announcementText", label: "Announcement 1 — Text", type: "textarea" },
    { name: "announcementImage", label: "Announcement 1 — Image URL" },
    { name: "announcementCta", label: "Announcement 1 — Button Label (default: Learn More)" },
    { name: "announcementCtaUrl", label: "Announcement 1 — Button URL" },
    { name: "announcementHeading2", label: "Announcement 2 — Heading" },
    { name: "announcementText2", label: "Announcement 2 — Text", type: "textarea" },
    { name: "announcementImage2", label: "Announcement 2 — Image URL" },
    { name: "announcementCta2", label: "Announcement 2 — Button Label" },
    { name: "announcementCtaUrl2", label: "Announcement 2 — Button URL" },
    { name: "announcementHeading3", label: "Announcement 3 — Heading" },
    { name: "announcementText3", label: "Announcement 3 — Text", type: "textarea" },
    { name: "announcementImage3", label: "Announcement 3 — Image URL" },
    { name: "announcementCta3", label: "Announcement 3 — Button Label" },
    { name: "announcementCtaUrl3", label: "Announcement 3 — Button URL" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-tryout-name)", editOnly: true },
  ],
  specialevent: [
    { name: "name", label: "Event Name", required: true },
    { name: "organizerName", label: "Contact Name", required: true },
    { name: "clubName", label: "Club Name" },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "eventType", label: "Event Type", required: true, options: ["Clinic", "Skills Challenge", "Soccer Festival", "Tournament Watch Party", "Fundraiser", "Awards Ceremony", "Pickup Game", "Other"] },
    { name: "ageGroup", label: "Age Group", required: true },
    { name: "gender", label: "Gender", required: true, options: ["Boys & Girls", "Boys", "Girls"] },
    { name: "dates", label: "Dates (e.g. March 15-16, 2026)", required: true },
    { name: "time", label: "Time (e.g. 5:00 PM - 7:00 PM)" },
    { name: "location", label: "Location / Venue" },
    { name: "cost", label: "Cost (e.g. $50 or Free)" },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "registrationUrl", label: "Registration URL" },
    { name: "website", label: "Website" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-event-name)", editOnly: true },
  ],
  trainingapp: [
    { name: "name", label: "App Name", required: true },
    { name: "providerName", label: "Developer / Company Name", required: true },
    { name: "category", label: "Category", required: true, options: ["Training", "Fitness & Conditioning", "Video Analysis", "Tactics & Strategy", "Player Development", "Team Management", "Social & Community", "Other"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "price", label: "Price (e.g. Free, $9.99/month)" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "aboutAuthor", label: "About the Developer (optional)", type: "richtext" },
    { name: "_links", label: "Links", type: "heading" },
    { name: "website", label: "Website / App Store Link" },
    { name: "appStoreUrl", label: "Apple App Store URL" },
    { name: "googlePlayUrl", label: "Google Play Store URL" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "linkedin", label: "LinkedIn URL" },
    { name: "twitter", label: "X / Twitter URL" },
    { name: "_profile", label: "Images & Video", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "App Icon / Screenshot", type: "image" },
    { name: "photos", label: "Additional Screenshots (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Demo Video (YouTube/Vimeo)" },
    { name: "_extraVideos", label: "Extra Videos (up to 5)", type: "heading" },
    { name: "extraVideos", label: "Extra Videos", type: "extra-videos", max: 5 },
    { name: "_announcement", label: "Special Offers (up to 3)", type: "heading" },
    { name: "announcementHeading", label: "Offer 1 — Heading (default: Special Offer)" },
    { name: "announcementText", label: "Offer 1 — Text", type: "textarea" },
    { name: "announcementImage", label: "Offer 1 — Image", type: "image" },
    { name: "announcementCta", label: "Offer 1 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl", label: "Offer 1 — Button Link URL" },
    { name: "announcementHeading2", label: "Offer 2 — Heading" },
    { name: "announcementText2", label: "Offer 2 — Text", type: "textarea" },
    { name: "announcementImage2", label: "Offer 2 — Image", type: "image" },
    { name: "announcementCta2", label: "Offer 2 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl2", label: "Offer 2 — Button Link URL" },
    { name: "announcementHeading3", label: "Offer 3 — Heading" },
    { name: "announcementText3", label: "Offer 3 — Text", type: "textarea" },
    { name: "announcementImage3", label: "Offer 3 — Image", type: "image" },
    { name: "announcementCta3", label: "Offer 3 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl3", label: "Offer 3 — Button Link URL" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-app-name)", editOnly: true },
  ],
  ebook: [
    { name: "name", label: "Ebook Title", required: true },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "aboutAuthor", label: "About the Author (optional)", type: "richtext" },
    { name: "price", label: "Price (e.g. Free, $9.99)", required: true },
    { name: "condition", label: "Format", required: true, options: ["PDF", "ePub", "Kindle", "Other"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "contactEmail", label: "Contact Email", required: true, type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_profile", label: "Photos", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Cover Image", type: "image" },
    { name: "photos", label: "Additional Photos (up to 5 URLs)", type: "photos" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-ebook-title)", editOnly: true },
  ],
  giveaway: [
    { name: "name", label: "Giveaway Name", required: true },
    { name: "description", label: "Description", required: true, type: "richtext" },
    { name: "aboutAuthor", label: "About the Provider (optional)", type: "richtext" },
    { name: "price", label: "Value (e.g. $50, Free)", required: true },
    { name: "condition", label: "Type", required: true, options: ["Physical Item", "Digital Download", "Gift Card", "Experience", "Other"] },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "contactEmail", label: "Contact Email", required: true, type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_profile", label: "Photos", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Main Photo", type: "image" },
    { name: "photos", label: "Additional Photos (up to 5 URLs)", type: "photos" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-giveaway-name)", editOnly: true },
  ],
  fundraiser: [
    { name: "_howitworks", label: "How it works: Donations are processed securely via Stripe. Proceeds are sent to the fundraiser creator, less a 10% platform fee. Donors can contribute between $5 and $500 per donation.", type: "warning" },
    { name: "name", label: "Fundraiser Title", required: true },
    { name: "slug", label: "URL Slug (soccer-near-me.com/fundraiser/your-slug)" },
    { name: "description", label: "Description — Tell supporters what this fundraiser is for", type: "richtext" },
    { name: "goal", label: "Fundraising Goal ($)", required: true },
    { name: "_tags", label: "Tags / Quick Info Bubbles", type: "heading" },
    { name: "tags", label: "Tags / Quick Info Bubbles", type: "tag-list" },
    { name: "_contact", label: "Contact Information", type: "heading" },
    { name: "coachName", label: "Contact Name", required: true },
    { name: "contactEmail", label: "Contact Email", type: "email", required: true },
    { name: "phone", label: "Contact Phone" },
    { name: "_announcement", label: "Special Announcements (up to 3)", type: "heading" },
    { name: "announcementHeading", label: "Announcement 1 — Heading (default: Special Announcement)" },
    { name: "announcementText", label: "Announcement 1 — Text", type: "textarea" },
    { name: "announcementImage", label: "Announcement 1 — Image", type: "image" },
    { name: "announcementCta", label: "Announcement 1 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl", label: "Announcement 1 — Button Link URL" },
    { name: "announcementHeading2", label: "Announcement 2 — Heading" },
    { name: "announcementText2", label: "Announcement 2 — Text", type: "textarea" },
    { name: "announcementImage2", label: "Announcement 2 — Image", type: "image" },
    { name: "announcementCta2", label: "Announcement 2 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl2", label: "Announcement 2 — Button Link URL" },
    { name: "announcementHeading3", label: "Announcement 3 — Heading" },
    { name: "announcementText3", label: "Announcement 3 — Text", type: "textarea" },
    { name: "announcementImage3", label: "Announcement 3 — Image", type: "image" },
    { name: "announcementCta3", label: "Announcement 3 — Button Text (default: Learn More →)" },
    { name: "announcementCtaUrl3", label: "Announcement 3 — Button Link URL" },
    { name: "_social", label: "Social Links", type: "heading" },
    { name: "website", label: "Website URL" },
    { name: "facebookUrl", label: "Facebook URL" },
    { name: "instagramUrl", label: "Instagram URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "imageUrl", label: "Hero Image", type: "image" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
  ],
  scrimmage: [
    { name: "teamName", label: "Team Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "level", label: "Level", required: true, options: ["Recreational", "Competitive", "Premier", "Select", "ECNL", "MLS Next", "Other"] },
    { name: "ageGroup", label: "Age Group", required: true, type: "age-select" },
    { name: "gender", label: "Gender", required: true, options: ["Boys", "Girls", "Coed"] },
    { name: "availability", label: "Availability", required: true, options: ["Looking for Scrimmage", "Open to Scrimmages", "Looking for Regular Scrimmage Partners"] },
    { name: "contactEmail", label: "Contact Email", required: true, type: "email" },
    { name: "phone", label: "Phone" },
    { name: "description", label: "Description", type: "richtext" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "imageUrl", label: "Team Photo", type: "image" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-team-name)", editOnly: true },
  ],
  consultant: [
    { name: "name", label: "Your Name", required: true },
    { name: "city", label: "City", required: true },
    { name: "country", label: "Country", required: true, type: "country" },
    { name: "state", label: "State", required: true, type: "state-select" },
    { name: "specialty", label: "Specialty", required: true, options: ["Clinical Biomechanics", "Injury Prevention & Rehab", "Sports Science", "Performance Analytics", "Strength & Conditioning", "Mental Performance", "Nutrition & Recovery", "Tactical & Strategy", "Sports Psychology", "Video Analysis", "Goalkeeper Development", "Academy & Club Development", "General"] },
    { name: "experience", label: "Experience & Background", required: true, type: "richtext" },
    { name: "credentials", label: "Credentials / Certifications", required: true, type: "richtext" },
    { name: "priceRange", label: "Rate / Pricing (e.g. $150/hr)", required: true },
    { name: "serviceArea", label: "Service Area (in-person or remote)", required: true },
    { name: "description", label: "Description", type: "richtext" },
    { name: "website", label: "Website" },
    { name: "email", label: "Contact Email", type: "email" },
    { name: "phone", label: "Phone" },
    { name: "_socials", label: "Social Media", type: "heading" },
    { name: "facebook", label: "Facebook URL" },
    { name: "instagram", label: "Instagram URL" },
    { name: "youtube", label: "YouTube URL" },
    { name: "_profile", label: "Images & Media", type: "heading" },
    { name: "_imgwarning", label: "Do not use Facebook or Imgur image links — they will expire.", type: "warning" },
    { name: "previewImage", label: "Preview Image (sidebar & sharing)", type: "image" },
    { name: "teamPhoto", label: "Sidebar Image", type: "image" },
    { name: "logo", label: "Logo / Headshot URL" },
    { name: "imageUrl", label: "Hero Banner Image", type: "hero-image-or-color" },
    { name: "address", label: "Office / Studio Address" },
    { name: "practiceSchedule", label: "Availability", type: "schedule" },
    { name: "photos", label: "Photos (up to 5 URLs)", type: "photos" },
    { name: "videoUrl", label: "Video URL (YouTube/Vimeo)" },
    { name: "_sponsors", label: "Sponsors (up to 3)", type: "heading" },
    { name: "sponsors", label: "Sponsors", type: "sponsors", max: 3 },
    { name: "_urlslug", label: "URL Slug", type: "heading", editOnly: true },
    { name: "slug", label: "URL Slug (e.g. my-consultant-name)", editOnly: true },
  ],
};

// Camps, tryouts, tournaments, scrimmages, college showcases and special events are now events a club or
// team adds from its profile (Add event), so they are no longer new listing types (Neil 2026-12-19).
// Existing listings of these types still open and edit as before.
const EVENT_TYPES = new Set<string>(["camp", "showcase", "tournament", "tryout", "scrimmage", "specialevent"]);

const TYPE_LABELS: Record<ListingType, string> = {
  club: "Club",
  team: "Team",
  trainer: "Trainer",
  camp: "Camp",
  showcase: "College Showcase",
  guest: "Guest Play Opportunity",
  tournament: "Tournament",
  futsal: "Futsal Team",
  trip: "International Trip",
  equipment: "Equipment",
  gear: "Gear",
  books: "Equipment",
  marketplace: "Equipment",
  player: "Player Profile",
  podcast: "Podcast",
  fbgroup: "Facebook Group",
  instagrampage: "Instagram Page",
  tiktokpage: "TikTok Page",
  service: "Other Product / Service",
  soccerbook: "Book & Author",
  photovideo: "Photo & Video Service",
  tryout: "Tryout",
  specialevent: "Special Event",
  recruiter: "College Recruiting Advisor",
  trainingapp: "Training App",
  ebook: "Ebook",
  giveaway: "Free Giveaway",
  blog: "Blog",
  youtube: "YouTube Channel",
  fundraiser: "Fundraiser",
  scrimmage: "Scrimmage",
  consultant: "Performance Consultant",
};

// ── Shared styles ──────────────────────────────────────────────

const inputClass = "w-full px-4 py-3 rounded-xl border border-border text-sm focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent";
const selectClass = inputClass + " bg-white";

// ── Image Field ──────────────────────────────────────────────────

function ImageField({ value, defaultImage, onChange }: { value: string; defaultImage: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <ImageUpload onUploaded={onChange} />
      <div className="flex items-center gap-2 text-xs text-muted">
        <span className="border-t border-border flex-1" />
        <span>or paste a URL</span>
        <span className="border-t border-border flex-1" />
      </div>
      <input
        type="url"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Image URL"
        className={inputClass}
      />
      <div className="flex items-center gap-2">
        {value && value !== defaultImage && (
          <button type="button" onClick={() => onChange(defaultImage)} className="text-xs text-accent hover:underline">
            {defaultImage ? "Reset to Default" : "Remove image"}
          </button>
        )}
        {!value && defaultImage && (
          <button type="button" onClick={() => onChange(defaultImage)} className="text-xs text-accent hover:underline">
            Use Default Image
          </button>
        )}
      </div>
      {value && (
        <img src={value} alt="Preview" className="rounded-lg max-h-40 object-cover border border-border" />
      )}
    </div>
  );
}

// ── Image Position Slider ────────────────────────────────────────

function ImagePositionSlider({ imageUrl, position, onChange, label }: { imageUrl: string; position: number; onChange: (v: number) => void; label?: string }) {
  if (!imageUrl) return null;
  return (
    <div className="space-y-2">
      <label className="text-xs font-medium text-muted">{label || "Adjust Image Crop Position"}</label>
      <div className="flex gap-4 items-start">
        <div className="w-32 h-32 rounded-lg overflow-hidden border border-border shrink-0">
          <img
            src={imageUrl}
            alt="Position preview"
            className="w-full h-full object-cover"
            style={{ objectPosition: `center ${position}%` }}
          />
        </div>
        <div className="flex flex-col items-center gap-1 py-1">
          <span className="text-[10px] text-muted">Top</span>
          <input
            type="range"
            min={0}
            max={100}
            value={position}
            onChange={(e) => onChange(Number(e.target.value))}
            className="h-24 accent-accent"
            style={{ writingMode: "vertical-lr", direction: "rtl" }}
          />
          <span className="text-[10px] text-muted">Bottom</span>
        </div>
        <span className="text-xs text-muted mt-1">{position}%</span>
      </div>
    </div>
  );
}

// ── Hero Image or Color Field ────────────────────────────────────

const HERO_COLORS = [
  { label: "Navy", value: "#1F4E79" },
  { label: "Forest", value: "#2D6A4F" },
  { label: "Red", value: "#DC373E" },
  { label: "Sky", value: "#3B82F6" },
  { label: "Purple", value: "#7C3AED" },
  { label: "Orange", value: "#EA580C" },
  { label: "Charcoal", value: "#374151" },
  { label: "Teal", value: "#0D9488" },
];

function HeroImageField({ value, defaultImage, onChange, imagePosition }: { value: string; defaultImage: string; onChange: (v: string) => void; imagePosition?: number }) {
  const isColor = value.startsWith("color:");
  const selectedColor = isColor ? value.replace("color:", "") : "";
  const imageUrl = isColor ? "" : value;

  return (
    <div className="space-y-3">
      <ImageUpload onUploaded={onChange} />
      <div className="flex items-center gap-2 text-xs text-muted">
        <span className="border-t border-border flex-1" />
        <span>or paste a URL</span>
        <span className="border-t border-border flex-1" />
      </div>
      <input
        type="url"
        value={imageUrl}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Image URL"
        className={inputClass}
      />
      <div className="flex items-center gap-2">
        {value && value !== defaultImage && !isColor && (
          <button type="button" onClick={() => onChange(defaultImage)} className="text-xs text-accent hover:underline">
            Reset to Default
          </button>
        )}
        {!value && (
          <button type="button" onClick={() => onChange(defaultImage)} className="text-xs text-accent hover:underline">
            Use Default Image
          </button>
        )}
        {isColor && (
          <button type="button" onClick={() => onChange(defaultImage)} className="text-xs text-accent hover:underline">
            Use Default Image Instead
          </button>
        )}
      </div>

      {/* Color picker */}
      <div>
        <p className="text-xs text-muted mb-2">Or pick a background color:</p>
        <div className="flex flex-wrap gap-2">
          {HERO_COLORS.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => onChange(`color:${c.value}`)}
              title={c.label}
              className={`w-10 h-10 rounded-lg border-2 transition-all ${selectedColor === c.value ? "border-accent scale-110 ring-2 ring-accent/30" : "border-border hover:scale-105"}`}
              style={{ backgroundColor: c.value }}
            />
          ))}
        </div>
      </div>

      {/* Preview */}
      {isColor && (
        <div className="rounded-lg overflow-hidden border border-border h-24 relative">
          <div className="w-full h-full" style={{ backgroundColor: selectedColor }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <span className="absolute bottom-2 left-3 text-white text-xs font-semibold drop-shadow-lg">Your title here</span>
        </div>
      )}
      {!isColor && imageUrl && (
        <div className="rounded-lg overflow-hidden border border-border h-32 relative">
          <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" style={{ objectPosition: `center ${imagePosition ?? 50}%` }} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
          <span className="absolute bottom-2 left-3 text-white text-xs font-semibold drop-shadow-lg">Hero banner preview</span>
        </div>
      )}
    </div>
  );
}

// ── Component ──────────────────────────────────────────────────

interface ListingFormProps {
  onSuccess: (newSlug?: string, newType?: string) => void;
  onCancel: () => void;
  mode?: "create" | "edit";
  defaultType?: ListingType;
  editType?: ListingType;
  editId?: string;
  initialData?: Record<string, string>;
  isAdmin?: boolean;
  /** Book whose series a newly created book should join. */
  seriesBookId?: string;
}

// ── Section grouping helper ──────────────────────────────────────
function groupFieldsIntoSections(fields: FieldDef[]) {
  const sections: { title: string; fields: FieldDef[] }[] = [];
  let current: { title: string; fields: FieldDef[] } = { title: "Basic Information", fields: [] };
  for (const field of fields) {
    if (field.type === "heading") {
      if (current.fields.length > 0) sections.push(current);
      current = { title: field.label, fields: [] };
    } else {
      current.fields.push(field);
    }
  }
  if (current.fields.length > 0) sections.push(current);
  return sections;
}

export function ListingForm({ onSuccess, onCancel, mode = "create", defaultType, editType, editId, initialData, isAdmin, seriesBookId }: ListingFormProps) {
  const isEdit = mode === "edit";
  const startType = editType || defaultType || "club";
  const [type, setType] = useState<ListingType>(startType);
  const [formData, setFormData] = useState<Record<string, string>>(
    initialData || { description: DEFAULT_DESCRIPTIONS[startType], imageUrl: getDefaultImages(startType).hero, teamPhoto: getDefaultImages(startType).sidebar, country: "United States" }
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [missingFields, setMissingFields] = useState<Set<string>>(new Set());
  const [eventsTried, setEventsTried] = useState(false);
  const [openSections, setOpenSections] = useState<Set<number>>(new Set());

  const baseFields = FIELDS[type];
  const allFields = type === "player" || type === "guest" // no Tagline on guest play listings (Neil 2026-12-17)
    ? baseFields
    : [baseFields[0], { name: "tagline", label: "Tagline (short subtitle shown on listing page)" } as FieldDef, ...baseFields.slice(1)];
  const fields = isEdit ? allFields : allFields.filter((f) => !f.editOnly);

  const setEventsJson = useCallback((json: string) => setFormData((prev) => ({ ...prev, events: json })), []);

  function handleChange(name: string, value: string) {
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (missingFields.has(name) && value) {
      setMissingFields((prev) => { const next = new Set(prev); next.delete(name); return next; });
    }
  }

  function handleTypeSwitch(t: ListingType) {
    setType(t);
    if (!isEdit) {
      setFormData({ description: DEFAULT_DESCRIPTIONS[t], imageUrl: getDefaultImages(t).hero, teamPhoto: getDefaultImages(t).sidebar, country: "United States" });
    }
    setOpenSections(new Set());
  }

  function toggleSection(index: number) {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  const sections = groupFieldsIntoSections(fields);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMissingFields(new Set());
    // Validate required fields (native required won't work for hidden sections)
    // A guest player profile has one photo; it is also the sharing / sidebar preview (Neil 2026-12-17: keep it simple).
    if (type === "player" && formData.teamPhoto) formData.previewImage = formData.teamPhoto;
    if (type === "guest" && !formData.previewImage && (formData.teamPhoto || formData.logo)) formData.previewImage = formData.teamPhoto || formData.logo;
    const missing = fields.filter((f) => f.required && f.type !== "heading" && !formData[f.name]);
    if (missing.length > 0) {
      setOpenSections(new Set(sections.map((_, i) => i)));
      setMissingFields(new Set(missing.map((f) => f.name)));
      setError(`Please fill in: ${missing.map((f) => f.label).join(", ")}`);
      setTimeout(() => {
        const el = document.querySelector(`[data-field="${missing[0].name}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
      return;
    }
    if (fields.some((f) => f.type === "guest-events")) {
      let rows: unknown = [];
      try { rows = JSON.parse(formData.events || "[]"); } catch { /* empty */ }
      const firstBad = Object.keys(validateEvents(rows).errors)[0];
      if (firstBad !== undefined) {
        setEventsTried(true);
        setOpenSections(new Set(sections.map((_, i) => i)));
        setError("Please fix the events marked in red.");
        setTimeout(() => document.getElementById(`event-row-${firstBad}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
        return;
      }
    }
    if (formData.originalPostUrl && !checkOptionalHttpUrl(formData.originalPostUrl).ok) {
      setError("Facebook or original post link must be a full link starting with https://");
      return;
    }
    // Character limits. A field that was already longer and is left unchanged is kept as stored.
    const tooLong = fields.find((f) => {
      if (!f.maxChars) return false;
      const v = formData[f.name] || "";
      const n = f.type === "richtext" ? plainTextLength(v) : v.length;
      return n > f.maxChars && v !== (initialData?.[f.name] ?? "");
    });
    if (tooLong) {
      setError(`${tooLong.label} is too long. The limit is ${tooLong.maxChars} characters.`);
      return;
    }
    setSubmitting(true);

    try {
      const typeChanged = isEdit && editType && type !== editType;

      if (typeChanged) {
        // Create new listing with the new type
        const createRes = await fetch("/api/listings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, data: formData }),
        });
        const createText = await createRes.text();
        const createJson = createText ? JSON.parse(createText) : {};
        if (!createRes.ok) throw new Error(createJson.error || "Failed to create listing");

        // Delete old listing
        await fetch("/api/listings", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: editType, id: editId }),
        });

        onSuccess(createJson.slug, type);
      } else {
        const url = isAdmin && isEdit ? "/api/admin" : "/api/listings";
        const method = isEdit ? "PUT" : "POST";
        const body = isAdmin && isEdit
          ? JSON.stringify({ action: "updateListing", type, id: editId, data: formData })
          : isEdit
          ? JSON.stringify({ type, id: editId, data: formData })
          : JSON.stringify({ type, data: formData, seriesBookId });

        const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body });
        const text = await res.text();
        let json: Record<string, unknown> = {};
        try { json = text ? JSON.parse(text) : {}; } catch { /* response wasn't JSON */ }
        if (!res.ok) throw new Error((json.error as string) || `Server error (${res.status}). Please try again.`);
        onSuccess((json.slug as string) || undefined, type);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save listing");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Listing type selector: not shown when the guest player dashboard opened the form for a profile or guest play listing (Neil 2026-12-17) */}
      {!(!isEdit && (defaultType === "player" || defaultType === "guest")) && (
        <div>
          <label className="block text-sm font-medium mb-2">Listing Type</label>
          {isEdit && type !== editType && (
            <p className="text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-2">
              Changing the listing type will move your listing to a new category. Your common info (name, location, description, etc.) will be preserved.
            </p>
          )}
          {!isEdit && (
            <p className="text-sm text-primary bg-[#f3f7fb] border border-border rounded-lg px-3 py-2 mb-3">
              Hosting a camp, tryout, tournament, scrimmage or college showcase? Add it as an <strong>event</strong> from your soccer organization's profile (Add event), so it shows on your profile and on the camps, tryouts or tournaments pages.
            </p>
          )}
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(TYPE_LABELS) as ListingType[]).filter((t) => t !== "marketplace" && t !== "books" && (isEdit || isAdmin || t !== "guest") && (t !== "player" || (isEdit && t === editType)) && (!EVENT_TYPES.has(t) || (isEdit && t === editType)) && t !== "team").map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleTypeSwitch(t)}
                className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors ${
                  type === t || (t === "club" && type === "team")
                    ? "bg-primary text-white border-primary"
                    : "bg-white border-border text-muted hover:border-primary/30"
                }`}
              >
                {t === "club" ? "Soccer Organization" : TYPE_LABELS[t]}
              </button>
            ))}
          </div>
          {/* Clubs and teams are one profile type that adds events (Neil 2026-12-19); this only picks the form. */}
          {(type === "club" || type === "team") && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm" role="group" aria-label="Club or team">
              <span className="font-medium text-primary mr-1">This profile is for</span>
              {(["club", "team"] as ListingType[]).map((t) => (
                <button key={t} type="button" onClick={() => handleTypeSwitch(t)} aria-pressed={type === t}
                  className={`px-3 py-1.5 rounded-full border font-medium transition-colors ${type === t ? "bg-primary text-white border-primary" : "bg-white border-border text-muted hover:border-primary/30"}`}>
                  {t === "club" ? "A club (several teams)" : "One team"}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Dynamic fields in collapsible sections */}
      {sections.map((section, si) => {
        const isOpen = openSections.has(si);
        return (
          <div key={si} className="rounded-2xl border border-border bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection(si)}
              className="w-full px-5 py-4 flex items-center justify-between bg-white hover:bg-slate-50 transition-colors"
            >
              <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-primary">{section.title}</h3>
              <svg className={`w-5 h-5 text-muted shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            <div className={`px-5 pb-5 space-y-4 border-t border-border ${isOpen ? "" : "hidden"}`}>
                {section.fields.map((field) => {
                  if (field.type === "checkbox") {
                    return (
                      <label key={field.name} data-field={field.name} className="flex items-start gap-2.5 text-sm font-semibold text-primary cursor-pointer">
                        <input
                          type="checkbox"
                          className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[#0F3154]"
                          checked={formData[field.name] === "true"}
                          onChange={(e) => handleChange(field.name, e.target.checked ? "true" : "false")}
                        />
                        <span>{field.label}</span>
                      </label>
                    );
                  }
                  if (field.type === "warning") {
                    return (
                      <div key={field.name} className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
                        {field.label}
                      </div>
                    );
                  }

                  const isMissing = missingFields.has(field.name);
                  return (
                    <div key={field.name} data-field={field.name}>
                      <label className={`block text-sm font-medium mb-1 ${isMissing ? "text-red-600" : ""}`}>
                        {field.label} {field.required && <span className={isMissing ? "text-red-600" : "text-accent"}>*</span>}
                        {isMissing && <span className="text-red-500 text-xs ml-2">Required</span>}
                      </label>

                      {/* Select with options */}
                      {field.options ? (
                        <select
                          value={formData[field.name] || ""}
                          onChange={(e) => handleChange(field.name, e.target.value)}
                          
                          className={selectClass}
                        >
                          <option value="">Select...</option>
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>{opt === "true" ? "Yes" : opt === "false" ? "No" : opt}</option>
                          ))}
                        </select>

                      /* Country with searchable datalist */
                      ) : field.type === "country" ? (
                        <select
                          value={formData[field.name] || "United States"}
                          onChange={(e) => handleChange(field.name, e.target.value)}
                          
                          className={selectClass}
                        >
                          {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
                        </select>

                      /* State dropdown (US) or free text (international) */
                      ) : field.type === "state-select" ? (
                        (formData.country || "United States") === "United States" ? (
                          <select
                            value={formData[field.name] || ""}
                            onChange={(e) => handleChange(field.name, e.target.value)}
                            
                            className={selectClass}
                          >
                            <option value="">Select state...</option>
                            {US_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={formData[field.name] || ""}
                            onChange={(e) => handleChange(field.name, e.target.value)}
                            placeholder="State / Province / Region"
                            className={inputClass}
                          />
                        )

                      /* Several events on one guest-play listing */
                      ) : field.type === "guest-events" ? (
                        <GuestEventsEditor
                          value={formData.events}
                          onChange={setEventsJson}
                          showErrors={eventsTried}
                          listingCity={formData.city}
                          listingState={formData.state}
                        />

                      /* Single age select */
                      ) : field.type === "age-select" ? (
                        <select
                          value={formData[field.name] || ""}
                          onChange={(e) => handleChange(field.name, e.target.value)}
                          
                          className={selectClass}
                        >
                          <option value="">Select age group...</option>
                          {AGE_GROUPS.map((a) => <option key={a} value={a}>{a}</option>)}
                        </select>

                      /* Age range (min–max) */
                      ) : field.type === "age-multi" ? (
                        <div className="grid grid-cols-2 gap-3">
                          <select
                            value={(formData[field.name] || "").split("–")[0] || ""}
                            onChange={(e) => {
                              const max = (formData[field.name] || "").split("–")[1] || "";
                              handleChange(field.name, max ? `${e.target.value}–${max}` : e.target.value);
                            }}
                            
                            className={selectClass}
                          >
                            <option value="">From...</option>
                            {AGE_GROUPS.filter((a) => a !== "All").map((a) => <option key={a} value={a}>{a}</option>)}
                          </select>
                          <select
                            value={(formData[field.name] || "").split("–")[1] || ""}
                            onChange={(e) => {
                              const min = (formData[field.name] || "").split("–")[0] || "";
                              handleChange(field.name, min ? `${min}–${e.target.value}` : e.target.value);
                            }}
                            
                            className={selectClass}
                          >
                            <option value="">To...</option>
                            {AGE_GROUPS.filter((a) => a !== "All").map((a) => <option key={a} value={a}>{a}</option>)}
                          </select>
                        </div>

                      /* Hero image with color picker */
                      ) : field.type === "hero-image-or-color" ? (
                        <div className="space-y-3">
                          <HeroImageField
                            value={formData[field.name] || ""}
                            defaultImage={DEFAULT_HERO_IMAGE}
                            onChange={(v) => handleChange(field.name, v)}
                            imagePosition={Number(formData.heroImagePosition) || 50}
                          />
                          {formData[field.name] && !formData[field.name].startsWith("color:") && formData[field.name] !== DEFAULT_HERO_IMAGE && (
                            <ImagePositionSlider
                              imageUrl={formData[field.name]}
                              position={Number(formData.heroImagePosition) || 50}
                              onChange={(v) => handleChange("heroImagePosition", String(v))}
                              label="Adjust Hero Banner Position"
                            />
                          )}
                        </div>

                      /* Image with default + reset */
                      ) : field.type === "image" ? (
                        <div className="space-y-3">
                          <ImageField
                            value={formData[field.name] || ""}
                            defaultImage={field.name === "teamPhoto" ? (type === "guest" ? "" : DEFAULT_SIDEBAR_IMAGE) : DEFAULT_HERO_IMAGE}
                            onChange={(v) => handleChange(field.name, v)}
                          />
                          {field.name === "teamPhoto" && formData.teamPhoto && formData.teamPhoto !== DEFAULT_SIDEBAR_IMAGE && (
                            <ImagePositionSlider
                              imageUrl={formData.teamPhoto}
                              position={Number(formData.imagePosition) || 50}
                              onChange={(v) => handleChange("imagePosition", String(v))}
                              label="Adjust Sidebar Image Position"
                            />
                          )}
                          {field.name === "imageUrl" && formData.imageUrl && formData.imageUrl !== DEFAULT_HERO_IMAGE && (
                            <ImagePositionSlider
                              imageUrl={formData.imageUrl}
                              position={Number(formData.heroImagePosition) || 50}
                              onChange={(v) => handleChange("heroImagePosition", String(v))}
                              label="Adjust Hero Banner Position"
                            />
                          )}
                        </div>

                      /* Photos (up to 5 URLs) */
                      ) : field.type === "photos" ? (
              <div className="space-y-2">
                {Array.from({ length: Math.min(5, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: string[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  return (
                    <div key={i} className="flex gap-2">
                      <input
                        type="url"
                        value={arr[i] || ""}
                        onChange={(e) => {
                          const updated = [...arr];
                          updated[i] = e.target.value;
                          handleChange(field.name, JSON.stringify(updated.filter(Boolean)));
                        }}
                        placeholder={`Photo URL ${i + 1}`}
                        className={inputClass}
                      />
                      {arr[i] && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = arr.filter((_, j) => j !== i);
                            handleChange(field.name, JSON.stringify(updated));
                          }}
                          className="px-2 text-red-500 hover:text-red-700 text-lg shrink-0"
                        >
                          x
                        </button>
                      )}
                    </div>
                  );
                })}
                <ImageUpload onUploaded={(url) => {
                  let arr: string[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  if (arr.length < 5) {
                    handleChange(field.name, JSON.stringify([...arr, url]));
                  }
                }} />
                <p className="text-xs text-muted">Upload or paste up to 5 photo URLs</p>
              </div>

            /* Media Links (up to 5 — title + URL) */
            ) : field.type === "media-links" ? (
              <div className="space-y-3">
                {Array.from({ length: Math.min(5, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: { url: string; title?: string }[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const link = arr[i] || { url: "", title: "" };
                  const updateLink = (key: string, val: string) => {
                    const updated = [...arr];
                    if (!updated[i]) updated[i] = { url: "", title: "" };
                    (updated[i] as Record<string, string>)[key] = val;
                    const filtered = updated.filter((l) => l.url || l.title);
                    handleChange(field.name, JSON.stringify(filtered));
                  };
                  return (
                    <div key={i} className="flex gap-2 items-start">
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={link.title || ""}
                          onChange={(e) => updateLink("title", e.target.value)}
                          placeholder="Link title (e.g. WRAL Feature Story)"
                          className={inputClass}
                        />
                        <input
                          type="url"
                          value={link.url || ""}
                          onChange={(e) => updateLink("url", e.target.value)}
                          placeholder="https://example.com/article"
                          className={inputClass}
                        />
                      </div>
                      {(link.url || link.title) && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = arr.filter((_, j) => j !== i);
                            handleChange(field.name, JSON.stringify(updated));
                          }}
                          className="px-2 text-red-500 hover:text-red-700 text-lg shrink-0 mt-2"
                        >
                          x
                        </button>
                      )}
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Add a title and URL for each media link</p>
              </div>

            /* Open Positions (up to 10 — title + description + apply URL) */
            ) : field.type === "open-positions" ? (
              <div className="space-y-3">
                {Array.from({ length: Math.min(field.max || 10, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: { title: string; description?: string; applyUrl?: string }[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const pos = arr[i] || { title: "", description: "", applyUrl: "" };
                  const updatePos = (key: string, val: string) => {
                    const updated = [...arr];
                    if (!updated[i]) updated[i] = { title: "", description: "", applyUrl: "" };
                    (updated[i] as Record<string, string>)[key] = val;
                    const filtered = updated.filter((p) => p.title);
                    handleChange(field.name, JSON.stringify(filtered));
                  };
                  return (
                    <div key={i} className="flex gap-2 items-start">
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={pos.title || ""}
                          onChange={(e) => updatePos("title", e.target.value)}
                          placeholder="Position title (e.g. Head Coach, GK Coach)"
                          className={inputClass}
                        />
                        <textarea
                          value={pos.description || ""}
                          onChange={(e) => updatePos("description", e.target.value)}
                          placeholder="Brief description (optional)"
                          className={inputClass}
                          rows={2}
                        />
                        <input
                          type="url"
                          value={pos.applyUrl || ""}
                          onChange={(e) => updatePos("applyUrl", e.target.value)}
                          placeholder="External apply URL (optional — leave blank for Contact Us)"
                          className={inputClass}
                        />
                      </div>
                      {pos.title && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = arr.filter((_, j) => j !== i);
                            handleChange(field.name, JSON.stringify(updated));
                          }}
                          className="px-2 text-red-500 hover:text-red-700 text-lg shrink-0 mt-2"
                        >
                          x
                        </button>
                      )}
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Add positions your club is hiring for. Leave &ldquo;apply URL&rdquo; blank to show a &ldquo;Contact Us&rdquo; button instead.</p>
              </div>

            /* Sponsors (up to 3 — image + title + description + link + CTA) */
            ) : field.type === "sponsors" ? (
              <div className="space-y-3">
                {Array.from({ length: Math.min(field.max || 3, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: { image: string; title: string; description: string; link: string; ctaText: string }[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const sp = arr[i] || { image: "", title: "", description: "", link: "", ctaText: "" };
                  const updateSp = (key: string, val: string) => {
                    const updated = [...arr];
                    if (!updated[i]) updated[i] = { image: "", title: "", description: "", link: "", ctaText: "" };
                    (updated[i] as Record<string, string>)[key] = val;
                    const filtered = updated.filter((s) => s.title);
                    handleChange(field.name, JSON.stringify(filtered));
                  };
                  return (
                    <div key={i} className="flex gap-2 items-start">
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={sp.title || ""}
                          onChange={(e) => updateSp("title", e.target.value)}
                          placeholder="Sponsor name"
                          className={inputClass}
                        />
                        <input
                          type="url"
                          value={sp.image || ""}
                          onChange={(e) => updateSp("image", e.target.value)}
                          placeholder="Logo / image URL"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={sp.description || ""}
                          onChange={(e) => updateSp("description", e.target.value.slice(0, 120))}
                          placeholder="Short description (max 120 chars)"
                          maxLength={120}
                          className={inputClass}
                        />
                        <input
                          type="url"
                          value={sp.link || ""}
                          onChange={(e) => updateSp("link", e.target.value)}
                          placeholder="Link URL (e.g. https://sponsor.com)"
                          className={inputClass}
                        />
                        <input
                          type="text"
                          value={sp.ctaText || ""}
                          onChange={(e) => updateSp("ctaText", e.target.value)}
                          placeholder="Button text (default: Visit Sponsor)"
                          className={inputClass}
                        />
                      </div>
                      {sp.title && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = arr.filter((_, j) => j !== i);
                            handleChange(field.name, JSON.stringify(updated));
                          }}
                          className="px-2 text-red-500 hover:text-red-700 text-lg shrink-0 mt-2"
                        >
                          x
                        </button>
                      )}
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Add up to 3 sponsors. Each sponsor shows as a card with image, name, description, and a link button.</p>
              </div>

            /* Staff Members (up to 3) */
            ) : field.type === "staff-members" ? (
              <div className="space-y-4">
                {Array.from({ length: Math.min(field.max || 3, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: { name: string; role: string; photo?: string; bio?: string }[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const sm = arr[i] || { name: "", role: "", photo: "", bio: "" };
                  const updateSm = (key: string, val: string) => {
                    const updated = [...arr];
                    if (!updated[i]) updated[i] = { name: "", role: "", photo: "", bio: "" };
                    (updated[i] as Record<string, string>)[key] = val;
                    const filtered = updated.filter((s) => s.name);
                    handleChange(field.name, JSON.stringify(filtered));
                  };
                  return (
                    <div key={i} className="flex gap-2 items-start">
                      <div className="flex-1 space-y-1.5">
                        <input type="text" value={sm.name || ""} onChange={(e) => updateSm("name", e.target.value)} placeholder="Staff member name" className={inputClass} />
                        <input type="text" value={sm.role || ""} onChange={(e) => updateSm("role", e.target.value)} placeholder="Role / title (e.g. Head Coach)" className={inputClass} />
                        <input type="url" value={sm.photo || ""} onChange={(e) => updateSm("photo", e.target.value)} placeholder="Photo URL" className={inputClass} />
                        <textarea value={sm.bio || ""} onChange={(e) => updateSm("bio", e.target.value.slice(0, 300))} placeholder="Short bio (max 300 chars)" maxLength={300} rows={3} className={inputClass + " resize-none"} />
                      </div>
                      {sm.name && (
                        <button type="button" onClick={() => { const updated = arr.filter((_, j) => j !== i); handleChange(field.name, JSON.stringify(updated)); }} className="px-2 text-red-500 hover:text-red-700 text-lg shrink-0 mt-2">x</button>
                      )}
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Add up to 3 staff members. Each shows a photo, name, role, and bio.</p>
              </div>

            /* Extra Videos (up to N — optional title + URL) */
            ) : field.type === "extra-videos" ? (
              <div className="space-y-3">
                {Array.from({ length: field.max || 5 }).map((_, i) => {
                  let arr: { title?: string; url: string }[] = [];
                  try {
                    const parsed = JSON.parse(formData[field.name] || "[]");
                    arr = parsed.map((item: string | { title?: string; url: string }) =>
                      typeof item === "string" ? { url: item } : item
                    );
                  } catch { /* */ }
                  const ev = arr[i] || { title: "", url: "" };
                  const updateEv = (key: string, val: string) => {
                    const next = Array.from({ length: field.max || 5 }).map((_, j) => arr[j] || { title: "", url: "" }) as { title?: string; url: string }[];
                    (next[i] as Record<string, string>)[key] = val;
                    const filtered = next.filter((v) => v.url?.trim());
                    handleChange(field.name, JSON.stringify(filtered));
                  };
                  return (
                    <div key={i} className="space-y-1.5 border border-border rounded-lg p-3 bg-gray-50">
                      <p className="text-xs font-medium text-muted">Video {i + 1}</p>
                      <input type="text" value={ev.title || ""} onChange={(e) => updateEv("title", e.target.value)} placeholder="Title (optional)" className={inputClass} />
                      <input type="url" value={ev.url || ""} onChange={(e) => updateEv("url", e.target.value)} placeholder="YouTube or Vimeo URL" className={inputClass} />
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Each video can have an optional title shown above it on the page.</p>
              </div>

            /* Game Highlights (up to 10 — title + URL) */
            ) : field.type === "game-highlights" ? (
              <div className="space-y-3">
                {Array.from({ length: Math.min(field.max || 10, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: { title: string; url: string }[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const gh = arr[i] || { title: "", url: "" };
                  const updateGh = (key: string, val: string) => {
                    const updated = [...arr];
                    if (!updated[i]) updated[i] = { title: "", url: "" };
                    (updated[i] as Record<string, string>)[key] = val;
                    const filtered = updated.filter((g) => g.title || g.url);
                    handleChange(field.name, JSON.stringify(filtered));
                  };
                  return (
                    <div key={i} className="flex gap-2 items-start">
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={gh.title || ""}
                          onChange={(e) => updateGh("title", e.target.value)}
                          placeholder="Game / highlight title (e.g. vs. FC Dallas — 2 Goals)"
                          className={inputClass}
                        />
                        <input
                          type="url"
                          value={gh.url || ""}
                          onChange={(e) => updateGh("url", e.target.value)}
                          placeholder="YouTube / Vimeo URL"
                          className={inputClass}
                        />
                      </div>
                      {gh.title && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = arr.filter((_, j) => j !== i);
                            handleChange(field.name, JSON.stringify(updated));
                          }}
                          className="px-2 text-red-500 hover:text-red-700 text-lg shrink-0 mt-2"
                        >
                          x
                        </button>
                      )}
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Add individual game highlights. Each shows as an embedded video with its title.</p>
              </div>

            /* Highlight Videos for public feed (up to 5 — title + URL + showOnHighlights toggle) */
            ) : field.type === "highlight-videos" ? (
              <div className="space-y-3">
                {Array.from({ length: Math.min(field.max || 5, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: { title: string; url: string; showOnHighlights: boolean }[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const hv = arr[i] || { title: "", url: "", showOnHighlights: false };
                  const updateHv = (key: string, val: string | boolean) => {
                    const updated = [...arr];
                    if (!updated[i]) updated[i] = { title: "", url: "", showOnHighlights: false };
                    (updated[i] as Record<string, string | boolean>)[key] = val;
                    const filtered = updated.filter((g) => g.title || g.url);
                    handleChange(field.name, JSON.stringify(filtered));
                  };
                  return (
                    <div key={i} className="flex gap-2 items-start">
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={hv.title || ""}
                          onChange={(e) => updateHv("title", e.target.value)}
                          placeholder="Video title (e.g. Season Highlights 2025)"
                          className={inputClass}
                        />
                        <input
                          type="url"
                          value={hv.url || ""}
                          onChange={(e) => updateHv("url", e.target.value)}
                          placeholder="YouTube / Vimeo URL"
                          className={inputClass}
                        />
                      </div>
                      {hv.title && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = arr.filter((_, j) => j !== i);
                            handleChange(field.name, JSON.stringify(updated));
                          }}
                          className="px-2 text-red-500 hover:text-red-700 text-lg shrink-0 mt-2"
                        >
                          x
                        </button>
                      )}
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Add up to 5 highlight videos (YouTube / Vimeo).</p>
              </div>

            /* Top Episodes (up to 10 — title + description + URL) */
            ) : field.type === "top-episodes" ? (
              <div className="space-y-3">
                {Array.from({ length: Math.min(field.max || 10, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: { title: string; description?: string; url: string }[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const ep = arr[i] || { title: "", description: "", url: "" };
                  const updateEp = (key: string, val: string) => {
                    const updated = [...arr];
                    if (!updated[i]) updated[i] = { title: "", description: "", url: "" };
                    (updated[i] as Record<string, string>)[key] = val;
                    const filtered = updated.filter((e) => e.title || e.url);
                    handleChange(field.name, JSON.stringify(filtered));
                  };
                  return (
                    <div key={i} className="flex gap-2 items-start">
                      <div className="flex-1 space-y-1.5">
                        <input
                          type="text"
                          value={ep.title || ""}
                          onChange={(e) => updateEp("title", e.target.value)}
                          placeholder="Episode title"
                          className={inputClass}
                        />
                        <textarea
                          value={ep.description || ""}
                          onChange={(e) => updateEp("description", e.target.value)}
                          placeholder="Short description (optional)"
                          rows={3}
                          className={inputClass}
                        />
                        <input
                          type="url"
                          value={ep.url || ""}
                          onChange={(e) => updateEp("url", e.target.value)}
                          placeholder="https://open.spotify.com/episode/..."
                          className={inputClass}
                        />
                      </div>
                      {(ep.title || ep.url) && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = arr.filter((_, j) => j !== i);
                            handleChange(field.name, JSON.stringify(updated));
                          }}
                          className="px-2 text-red-500 hover:text-red-700 text-lg shrink-0 mt-2"
                        >
                          x
                        </button>
                      )}
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Add your top episodes with title, optional description, and link</p>
              </div>

            /* Events (up to 5) */
            ) : field.type === "events" ? (
              <div className="space-y-3">
                {Array.from({ length: Math.min(5, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: { name: string; date: string; location: string; type: string }[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const ev = arr[i] || { name: "", date: "", location: "", type: "" };
                  const updateEvent = (key: string, val: string) => {
                    const updated = [...arr];
                    if (!updated[i]) updated[i] = { name: "", date: "", location: "", type: "" };
                    (updated[i] as Record<string, string>)[key] = val;
                    const filtered = updated.filter((e) => e.name || e.date || e.location || e.type);
                    handleChange(field.name, JSON.stringify(filtered));
                  };
                  return (
                    <div key={i} className="grid grid-cols-2 gap-2 p-3 rounded-xl border border-border bg-surface">
                      <input type="text" value={ev.name} onChange={(e) => updateEvent("name", e.target.value)} placeholder="Event Name" className={inputClass} />
                      <input type="text" value={ev.date} onChange={(e) => updateEvent("date", e.target.value)} placeholder="Date (e.g. March 15, 2026)" className={inputClass} />
                      <input type="text" value={ev.location} onChange={(e) => updateEvent("location", e.target.value)} placeholder="Location" className={inputClass} />
                      <select value={ev.type} onChange={(e) => updateEvent("type", e.target.value)} className={inputClass + " bg-white"}>
                        <option value="">Event Type...</option>
                        <option value="Tryout">Tryout</option>
                        <option value="Tournament">Tournament</option>
                        <option value="Showcase">Showcase</option>
                        <option value="Training Session">Training Session</option>
                      </select>
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Add up to 5 upcoming events</p>
              </div>

            /* Tournament list (up to 10 names) */
            ) : field.type === "tournament-list" ? (
              <div className="space-y-2">
                {Array.from({ length: Math.min(field.max || 10, ((() => { try { return JSON.parse(formData[field.name] || "[]").length; } catch { return 0; } })()) + 1) }).map((_, i) => {
                  let arr: string[] = [];
                  try { arr = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  return (
                    <div key={i} className="flex gap-2">
                      <input
                        type="text"
                        value={arr[i] || ""}
                        onChange={(e) => {
                          const updated = [...arr];
                          updated[i] = e.target.value;
                          handleChange(field.name, JSON.stringify(updated.filter(Boolean)));
                        }}
                        placeholder={`Tournament name ${i + 1}`}
                        className={inputClass}
                      />
                      {arr[i] && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = arr.filter((_, j) => j !== i);
                            handleChange(field.name, JSON.stringify(updated));
                          }}
                          className="px-2 text-red-500 hover:text-red-700 text-lg shrink-0"
                        >
                          x
                        </button>
                      )}
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Add tournament names your team competes in annually</p>
              </div>

            /* Practice schedule checkboxes */
            ) : field.type === "schedule" ? (
              <div className="flex flex-wrap gap-2">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => {
                  let days: string[] = [];
                  try { days = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const active = days.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => {
                        const updated = active ? days.filter((d) => d !== day) : [...days, day];
                        handleChange(field.name, JSON.stringify(updated));
                      }}
                      className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        active
                          ? "bg-accent text-white border-accent"
                          : "bg-white border-border text-muted hover:border-accent/30"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>

            /* Guest player: up to two positions; the first is saved as position, the second as secondaryPosition (Neil 2026-12-17) */
            ) : field.type === "player-positions" ? (
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {["GK", "CB", "FB/WB", "CDM", "CM", "CAM", "Winger", "ST"].map((pos) => {
                  const picked = [formData.position, formData.secondaryPosition].filter(Boolean) as string[];
                  const selected = picked.includes(pos);
                  return (
                    <label key={pos} className="inline-flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="checkbox"
                        className="w-4 h-4 accent-[var(--color-accent,#DC373E)] rounded-full"
                        checked={selected}
                        onChange={() => {
                          const next = selected ? picked.filter((p) => p !== pos) : picked.length >= 2 ? [picked[1], pos] : [...picked, pos];
                          handleChange("position", next[0] || "");
                          handleChange("secondaryPosition", next[1] || "");
                        }}
                      />
                      {pos}
                    </label>
                  );
                })}
              </div>
            /* Positions selector */
            ) : field.type === "positions" ? (
              <div className="flex flex-wrap gap-2">
                {SOCCER_POSITIONS.map((pos) => {
                  const current = formData[field.name] || "";
                  const isAll = current === "All Positions";
                  const selected = isAll ? pos === "All Positions" : current.split(", ").includes(pos);
                  return (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => {
                        if (pos === "All Positions") {
                          handleChange(field.name, isAll ? "" : "All Positions");
                        } else {
                          const parts = current === "All Positions" ? [] : current.split(", ").filter(Boolean);
                          const updated = selected ? parts.filter((p) => p !== pos) : [...parts, pos];
                          handleChange(field.name, updated.join(", "));
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                        selected
                          ? "bg-accent text-white border-accent"
                          : "bg-white border-border text-muted hover:border-accent/30"
                      }`}
                    >
                      {pos}
                    </button>
                  );
                })}
              </div>

            /* Tag list — 3 fixed rows with permanent emojis */
            ) : field.type === "tag-list" ? (
              <div className="space-y-2">
                {(() => {
                  const TAG_EMOJIS = ["⚽", "📍", "☀️"];
                  const TAG_PLACEHOLDERS = ["Youth Soccer", "Cary, NC", "Summer 2026"];
                  const TAG_MAX = 30;
                  let allTags: string[] = [];
                  try { allTags = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  // Strip emoji prefix if stored with it
                  const stripEmoji = (t: string, emoji: string) => t.startsWith(emoji) ? t.slice(emoji.length).trimStart() : t;
                  // Map stored tags back to 3 slots by matching emoji prefix
                  const vals = TAG_EMOJIS.map((em) => {
                    const match = allTags.find(t => t.startsWith(em));
                    return match ? stripEmoji(match, em) : "";
                  });
                  const updateTag = (i: number, val: string) => {
                    const updated = [...vals];
                    updated[i] = val.slice(0, TAG_MAX);
                    const result = updated.map((v, j) => v ? `${TAG_EMOJIS[j]} ${v}` : "").filter(Boolean);
                    handleChange(field.name, JSON.stringify(result));
                  };
                  return TAG_EMOJIS.map((emoji, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-xl w-8 text-center shrink-0">{emoji}</span>
                      <input
                        type="text"
                        value={vals[i]}
                        onChange={(e) => updateTag(i, e.target.value)}
                        maxLength={TAG_MAX}
                        placeholder={TAG_PLACEHOLDERS[i]}
                        className={inputClass}
                      />
                      <span className="text-[11px] text-muted shrink-0 w-10 text-right">{vals[i].length}/{TAG_MAX}</span>
                    </div>
                  ));
                })()}
                <p className="text-xs text-muted">These appear as bubbles under your fundraiser title.</p>
              </div>

            /* Roster entries */
            ) : field.type === "roster" ? (
              <div className="space-y-3">
                {(() => {
                  let entries: { playerName: string; position?: string; ageGroup?: string; bio?: string }[] = [];
                  try { entries = JSON.parse(formData[field.name] || "[]"); } catch { /* */ }
                  const updateEntry = (i: number, key: string, val: string) => {
                    const updated = [...entries];
                    updated[i] = { ...updated[i], [key]: val };
                    handleChange(field.name, JSON.stringify(updated));
                  };
                  const addEntry = () => {
                    handleChange(field.name, JSON.stringify([...entries, { playerName: "" }]));
                  };
                  const removeEntry = (i: number) => {
                    handleChange(field.name, JSON.stringify(entries.filter((_, j) => j !== i)));
                  };
                  return (
                    <>
                      {entries.map((entry, i) => (
                        <div key={i} className="border border-border rounded-xl p-3 space-y-2 bg-surface/50">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-muted">Player {i + 1}</span>
                            <button type="button" onClick={() => removeEntry(i)} className="text-red-500 hover:text-red-700 text-xs font-bold">Remove</button>
                          </div>
                          <input type="text" value={entry.playerName || ""} onChange={(e) => updateEntry(i, "playerName", e.target.value)} placeholder="Player Name *" className={inputClass} />
                          <div className="grid grid-cols-2 gap-2">
                            <input type="text" value={entry.position || ""} onChange={(e) => updateEntry(i, "position", e.target.value)} placeholder="Position" className={inputClass} />
                            <input type="text" value={entry.ageGroup || ""} onChange={(e) => updateEntry(i, "ageGroup", e.target.value)} placeholder="Age Group" className={inputClass} />
                          </div>
                          <input type="text" value={entry.bio || ""} onChange={(e) => updateEntry(i, "bio", e.target.value)} placeholder="Short bio (optional)" className={inputClass} />
                        </div>
                      ))}
                      <button type="button" onClick={addEntry} className="w-full py-2 border-2 border-dashed border-border rounded-xl text-sm font-medium text-muted hover:border-accent/50 hover:text-accent transition-colors">
                        + Add Player
                      </button>
                    </>
                  );
                })()}
              </div>

            /* Rich Text Editor */
            ) : field.type === "richtext" ? (
              <RichTextEditor
                maxChars={field.maxChars}
                content={formData[field.name] || ""}
                onChange={(html) => handleChange(field.name, html)}
                placeholder={field.label}
              />

            /* Textarea */
            ) : field.type === "textarea" ? (
              <textarea
                value={formData[field.name] || ""}
                onChange={(e) => handleChange(field.name, e.target.value)}

                rows={4}
                className={inputClass + " resize-none"}
              />

            /* Logo URL with preview */
            ) : field.name === "logo" ? (
              <div className="space-y-2">
                <ImageUpload onUploaded={(url) => handleChange(field.name, url)} />
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="border-t border-border flex-1" />
                  <span>or paste a URL</span>
                  <span className="border-t border-border flex-1" />
                </div>
                <input
                  type="url"
                  value={formData[field.name] || ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className={inputClass}
                />
                {formData[field.name] && (
                  <img
                    src={formData[field.name]}
                    alt="Logo preview"
                    className="h-16 w-16 rounded-lg object-contain border border-border"
                  />
                )}
              </div>

                      /* Default text/email/number input */
                      ) : (
                        <input
                          type={field.type || "text"}
                          value={formData[field.name] || ""}
                          onChange={(e) => handleChange(field.name, e.target.value)}
                          maxLength={field.maxChars}
                          className={inputClass}
                        />
                      )}
                      {field.maxChars && (
                        <CharCount n={field.type === "richtext" ? plainTextLength(formData[field.name]) : (formData[field.name] || "").length} max={field.maxChars} />
                      )}
                      {field.hint && <p className="mt-1 text-sm text-muted">{field.hint}</p>}
                    </div>
                  );
                })}
              </div>
          </div>
        );
      })}

      {error && <p className="text-red-600 text-sm font-medium bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 py-3 rounded-xl bg-accent text-white font-semibold hover:bg-accent-hover transition-colors disabled:opacity-50"
        >
          {submitting ? "Saving..." : isEdit ? "Save Changes" : `Create ${TYPE_LABELS[type]}`}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-6 py-3 rounded-xl border border-border font-semibold text-muted hover:bg-surface transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
