export interface MediaLink {
  url: string;
  title?: string;
  description?: string;
  image?: string;
}

export interface Sponsor {
  image: string;
  title: string;
  description: string;
  link: string;
  ctaText: string;
}

export interface ProfileFields {
  teamPhoto?: string;
  photos?: string[];
  videoUrl?: string;
  practiceSchedule?: string[];
  address?: string;
  imageUrl?: string;
  logo?: string;
  socialMedia?: { facebook?: string; instagram?: string; youtube?: string; linkedin?: string; twitter?: string };
  phone?: string;
  mediaLinks?: MediaLink[];
  imagePosition?: number;
  heroImagePosition?: number;
  tagline?: string;
  previewImage?: string;
  sponsors?: Sponsor[];
}

export interface Club extends ProfileFields {
  /** Owner opted in to Soccer Near Me artwork for a missing cover or logo (off by default). */
  useDirectoryArt?: boolean;
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  country?: string;
  level: string;
  league?: string;
  leagueUrl?: string;
  ageGroups: string;
  gender: string;
  teamCount: number;
  description: string;
  website?: string;
  email?: string;
  blogUrl?: string;
  announcementHeading?: string;
  announcementText?: string;
  announcementImage?: string;
  announcementCta?: string;
  announcementCtaUrl?: string;
  announcementHeading2?: string;
  announcementText2?: string;
  announcementImage2?: string;
  announcementCta2?: string;
  announcementCtaUrl2?: string;
  announcementHeading3?: string;
  announcementText3?: string;
  announcementImage3?: string;
  announcementCta3?: string;
  announcementCtaUrl3?: string;
  openPositions?: { title: string; description?: string; applyUrl?: string }[];
  scholarshipsAvailable?: string;
  guestPlayersWelcomed?: string;
  fundraiserSlug?: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TeamEvent {
  name: string;
  date: string;
  location: string;
  type: string;
}

export interface Team extends ProfileFields {
  useDirectoryArt?: boolean;
  id: string;
  slug: string;
  name: string;
  clubId?: string;
  clubName?: string;
  city: string;
  state: string;
  country?: string;
  level: string;
  ageGroup: string;
  gender: string;
  coach: string;
  lookingForPlayers: boolean;
  guestPlayersWelcome: boolean;
  positionsNeeded?: string;
  season: string;
  description?: string;
  events?: TeamEvent[];
  annualTournaments?: string[];
  announcementHeading?: string;
  announcementText?: string;
  announcementImage?: string;
  announcementCta?: string;
  announcementCtaUrl?: string;
  announcementHeading2?: string;
  announcementText2?: string;
  announcementImage2?: string;
  announcementCta2?: string;
  announcementCtaUrl2?: string;
  announcementHeading3?: string;
  announcementText3?: string;
  announcementImage3?: string;
  announcementCta3?: string;
  announcementCtaUrl3?: string;
  scholarshipsAvailable?: string;
  guestPlayersWelcomed?: string;
  fundraiserSlug?: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Trainer extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  country?: string;
  specialty: string;
  experience: string;
  credentials: string;
  priceRange: string;
  serviceArea: string;
  description?: string;
  rating: number;
  reviewCount: number;
  website?: string;
  email?: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Recruiter extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  country?: string;
  specialty: string;
  experience: string;
  credentials: string;
  priceRange: string;
  serviceArea: string;
  description?: string;
  rating: number;
  reviewCount: number;
  website?: string;
  email?: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Camp extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  organizerName: string;
  city: string;
  state: string;
  country?: string;
  campType: "Elite ID Camp" | "Recreational Camp" | "Position-Specific Clinic" | "College Showcase" | "Specialty Clinic" | "Day Camp";
  ageRange: string;
  dates: string;
  price: string;
  gender: string;
  location?: string;
  description: string;
  registrationUrl?: string;
  email?: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  announcementHeading?: string;
  announcementText?: string;
  announcementImage?: string;
  announcementCta?: string;
  announcementCtaUrl?: string;
  announcementHeading2?: string;
  announcementText2?: string;
  announcementImage2?: string;
  announcementCta2?: string;
  announcementCtaUrl2?: string;
  announcementHeading3?: string;
  announcementText3?: string;
  announcementImage3?: string;
  announcementCta3?: string;
  announcementCtaUrl3?: string;
}

export interface Tryout extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  organizerName: string;
  clubName?: string;
  city: string;
  state: string;
  country?: string;
  tryoutType: string;
  ageGroup: string;
  gender: string;
  dates: string;
  time?: string;
  location?: string;
  cost?: string;
  description: string;
  registrationUrl?: string;
  website?: string;
  email?: string;
  phone?: string;
  isPast: boolean;
  featured: boolean;
  announcementHeading?: string;
  announcementText?: string;
  announcementImage?: string;
  announcementCta?: string;
  announcementCtaUrl?: string;
  announcementHeading2?: string;
  announcementText2?: string;
  announcementImage2?: string;
  announcementCta2?: string;
  announcementCtaUrl2?: string;
  announcementHeading3?: string;
  announcementText3?: string;
  announcementImage3?: string;
  announcementCta3?: string;
  announcementCtaUrl3?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SpecialEvent extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  organizerName: string;
  clubName?: string;
  city: string;
  state: string;
  country?: string;
  eventType: string;
  ageGroup: string;
  gender: string;
  dates: string;
  time?: string;
  location?: string;
  cost?: string;
  description: string;
  registrationUrl?: string;
  website?: string;
  email?: string;
  phone?: string;
  isPast: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GuestOpportunity extends ProfileFields {
  id: string;
  slug: string;
  teamName: string;
  city: string;
  state: string;
  country?: string;
  level: string;
  ageGroup: string;
  gender: string;
  dates: string;
  tournament: string;
  positionsNeeded: string;
  /** Optional public link to the original post (Facebook or elsewhere). */
  originalPostUrl?: string;
  /** Set when the owner marks the listing Filled (after the engagement migration). */
  filledAt?: string;
  contactEmail: string;
  description?: string;
  /** Public website link, shown in the side card (Neil 2026-12-26; column added by add_listing_side_image.sql). */
  websiteUrl?: string;
  /** The owner's image above the details side card (Neil 2026-12-26); undefined = branded default. */
  sideImage?: string;
  /** Hero photo position "X% Y%" set by the owner (Neil 2026-12-26; add_listing_updates.sql). */
  heroPos?: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  date: string;
  readTime: string;
  featured: boolean;
  coverImage?: string;
}

export interface Tournament extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  organizer: string;
  city: string;
  state: string;
  country?: string;
  dates: string;
  ageGroups: string;
  gender: string;
  level: string;
  entryFee: string;
  format: string;
  description: string;
  registrationUrl?: string;
  email?: string;
  region: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FutsalTeam extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  clubName?: string;
  city: string;
  state: string;
  country?: string;
  level: string;
  ageGroup: string;
  gender: string;
  coach: string;
  lookingForPlayers: boolean;
  positionsNeeded?: string;
  season: string;
  description?: string;
  format: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InternationalTrip extends ProfileFields {
  id: string;
  slug: string;
  tripName: string;
  organizer: string;
  destination: string;
  city: string;
  state: string;
  country?: string;
  dates: string;
  ageGroup: string;
  gender: string;
  level: string;
  price?: string;
  spotsAvailable?: string;
  contactEmail: string;
  description?: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  staffMembers?: { name: string; role: string; photo?: string; bio?: string }[];
  extraVideos?: { title?: string; url: string }[];
}

export interface MarketplaceItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: string;
  condition: string;
  city: string;
  state: string;
  country?: string;
  contactEmail: string;
  phone?: string;
  imageUrl?: string;
  previewImage?: string;
  heroImagePosition?: number;
  photos?: string[];
  aboutAuthor?: string;
  tagline?: string;
  announcementHeading?: string;
  announcementText?: string;
  announcementImage?: string;
  announcementCta?: string;
  announcementCtaUrl?: string;
  sponsors?: Sponsor[];
  videoUrl?: string;
  extraVideos?: { title?: string; url: string }[];
  featured: boolean;
  createdAt: string;
}

export interface GameHighlight {
  title: string;
  url: string;
}

export interface HighlightVideo {
  url: string;
  title: string;
  showOnHighlights: boolean;
}

export interface PlayerProfile extends ProfileFields {
  id: string;
  slug: string;
  playerName: string;
  position: string;
  secondaryPosition?: string;
  birthYear: string;
  birthMonth?: string;
  height?: string;
  preferredFoot?: string;
  currentClub?: string;
  league?: string;
  teamName?: string;
  favoriteTeam?: string;
  favoritePlayer?: string;
  gameHighlights?: GameHighlight[];
  highlightVideos?: HighlightVideo[];
  cvUrl?: string;
  availableForGuestPlay?: boolean;
  lookingForTeam?: boolean;
  /** Owner switch: false = Contact parent/guardian is disabled and the contact APIs refuse. */
  contactAvailable: boolean;
  city: string;
  state: string;
  country?: string;
  level: string;
  gender: string;
  gpa?: string;
  description?: string;
  lookingFor?: string;
  contactEmail: string;
  videoUrl2?: string;
  videoUrl3?: string;
  featured: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type GuestPostCategory = "Looking for Players" | "Looking for Team" | "Tournament Guest Play" | "Showcase Opportunity" | "General";

export interface GuestPost {
  id: string;
  title: string;
  slug: string;
  category: GuestPostCategory;
  body: string;
  userId: string;
  userName: string;
  viewCount: number;
  isPinned: boolean;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
  // Community listing fields (all optional; older posts only have title/category/body)
  ageGroup?: string;
  gender?: string;
  location?: string;
  position?: string;
  eventName?: string;
  eventDates?: string;
  level?: string;
  photos?: string[];
  videoUrl?: string;
  originalPostUrl?: string;
  /** Who posted it in the Facebook group (listings added from the group). */
  originalPoster?: string;
  tryout?: boolean;
  birthMonth?: string;
  playerProfileId?: string;
  /** Set when the owner marks the post Filled. */
  filledAt?: string;
  /** Optional explicit last day (YYYY-MM-DD); otherwise eventDates is parsed. */
  endsAt?: string;
  /** Added by an admin on the poster's behalf (shown as "Added by MyGuestPlayers"). */
  addedByAdmin?: boolean;
  /** Team posts: the Soccer Near Me team profile this listing belongs to (Neil 2026-12-17). */
  teamId?: string;
  /** Team posts: the team's website, shown under Original post (Neil 2026-12-17). */
  websiteUrl?: string;
  /** Player posts with no photo: the picked "male" | "female" avatar artwork (Neil 2026-12-23). */
  avatarId?: string;
  /** The owner's image above the details side card (Neil 2026-12-26); undefined = branded default. */
  sideImage?: string;
  /** Hero photo position "X% Y%" set by the owner (Neil 2026-12-26; add_listing_updates.sql). */
  heroPos?: string;
}

/** The two listing kinds of the community board, stored in guest_posts.category. */
export const PLAYER_SEEKING_TEAM: GuestPostCategory = "Looking for Team";
export const TEAM_SEEKING_PLAYERS: GuestPostCategory = "Looking for Players";

export interface GuestPostComment {
  id: string;
  postId: string;
  body: string;
  userId: string;
  userName: string;
  createdAt: string;
  updatedAt: string;
}

export interface TopEpisode {
  title: string;
  description?: string;
  url: string;
}

export interface FeaturedVideo {
  title: string;
  description?: string;
  url: string;
}

export interface Podcast extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  hostName: string;
  category: string;
  city: string;
  state: string;
  country?: string;
  description?: string;
  website?: string;
  rssFeedUrl?: string;
  followUrl?: string;
  email?: string;
  topEpisodes?: TopEpisode[];
  videoUrl2?: string;
  videoUrl3?: string;
  hostHeading?: string;
  hostImage?: string;
  hostBio?: string;
  previewImage?: string;
  featured: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface FacebookGroup extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  adminName: string;
  category: string;
  groupUrl: string;
  memberCount?: string;
  privacy: string;
  city: string;
  state: string;
  country?: string;
  description?: string;
  website?: string;
  email?: string;
  featured: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface InstagramPage extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  ownerName: string;
  category: string;
  pageUrl: string;
  followerCount?: string;
  privacy: string;
  city: string;
  state: string;
  country?: string;
  description?: string;
  website?: string;
  email?: string;
  phone?: string;
  tagline?: string;
  videoUrl2?: string;
  videoUrl3?: string;
  featured: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface TikTokPage extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  ownerName: string;
  category: string;
  pageUrl: string;
  followerCount?: string;
  privacy: string;
  city: string;
  state: string;
  country?: string;
  description?: string;
  website?: string;
  email?: string;
  phone?: string;
  tagline?: string;
  videoUrl2?: string;
  videoUrl3?: string;
  featured: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Service extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  providerName: string;
  category: string;
  city: string;
  state: string;
  country?: string;
  price?: string;
  description?: string;
  website?: string;
  email?: string;
  announcementHeading?: string;
  announcementText?: string;
  announcementImage?: string;
  announcementCta?: string;
  announcementCtaUrl?: string;
  announcementHeading2?: string;
  announcementText2?: string;
  announcementImage2?: string;
  announcementCta2?: string;
  announcementCtaUrl2?: string;
  announcementHeading3?: string;
  announcementText3?: string;
  announcementImage3?: string;
  announcementCta3?: string;
  announcementCtaUrl3?: string;
  aboutAuthor?: string;
  featured: boolean;
  status?: string;
  userId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface TrainingApp extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  providerName: string;
  appStoreUrl?: string;
  googlePlayUrl?: string;
  category: string;
  city: string;
  state: string;
  country?: string;
  price?: string;
  description?: string;
  website?: string;
  email?: string;
  announcementHeading?: string;
  announcementText?: string;
  announcementImage?: string;
  announcementCta?: string;
  announcementCtaUrl?: string;
  announcementHeading2?: string;
  announcementText2?: string;
  announcementImage2?: string;
  announcementCta2?: string;
  announcementCtaUrl2?: string;
  announcementHeading3?: string;
  announcementText3?: string;
  announcementImage3?: string;
  announcementCta3?: string;
  announcementCtaUrl3?: string;
  aboutAuthor?: string;
  extraVideos?: { title?: string; url: string }[];
  featured: boolean;
  status?: string;
  userId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface FeaturedPost {
  title: string;
  description?: string;
  url: string;
}

export interface Blog extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  authorName: string;
  category: string;
  city: string;
  state: string;
  country?: string;
  description?: string;
  website?: string;
  rssFeedUrl?: string;
  subscribeUrl?: string;
  email?: string;
  featuredPosts?: FeaturedPost[];
  videoUrl2?: string;
  videoUrl3?: string;
  authorHeading?: string;
  authorImage?: string;
  authorBio?: string;
  featured: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface YoutubeChannel extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  creatorName: string;
  category: string;
  city: string;
  state: string;
  country?: string;
  description?: string;
  website?: string;
  channelUrl?: string;
  subscribeUrl?: string;
  email?: string;
  featuredVideos?: FeaturedVideo[];
  videoUrl2?: string;
  videoUrl3?: string;
  creatorHeading?: string;
  creatorImage?: string;
  creatorBio?: string;
  featured: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface Scrimmage extends ProfileFields {
  id: string;
  slug: string;
  teamName: string;
  city: string;
  state: string;
  country?: string;
  level: string;
  ageGroup: string;
  gender: string;
  availability: string;
  contactEmail: string;
  description?: string;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MediaAppearance {
  title: string;
  url: string;
  type?: string;
  description?: string;
}

export interface SoccerBook extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  author: string;
  category: string;
  city: string;
  state: string;
  country?: string;
  price?: string;
  description?: string;
  authorImage?: string;
  link2Label?: string;
  link2Url?: string;
  link3Label?: string;
  link3Url?: string;
  website?: string;
  email?: string;
  mediaAppearances?: MediaAppearance[];
  announcementHeading?: string;
  announcementText?: string;
  announcementImage?: string;
  announcementCta?: string;
  announcementCtaUrl?: string;
  announcementHeading2?: string;
  announcementText2?: string;
  announcementImage2?: string;
  announcementCta2?: string;
  announcementCtaUrl2?: string;
  announcementHeading3?: string;
  announcementText3?: string;
  announcementImage3?: string;
  announcementCta3?: string;
  announcementCtaUrl3?: string;
  aboutAuthor?: string;
  extraVideos?: { title?: string; url: string }[];
  featured: boolean;
  status?: string;
  userId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PhotoVideoService extends ProfileFields {
  id: string;
  slug: string;
  name: string;
  providerName: string;
  category: string;
  city: string;
  state: string;
  country?: string;
  price?: string;
  description?: string;
  website?: string;
  email?: string;
  announcementHeading?: string;
  announcementText?: string;
  announcementImage?: string;
  announcementCta?: string;
  announcementCtaUrl?: string;
  announcementHeading2?: string;
  announcementText2?: string;
  announcementImage2?: string;
  announcementCta2?: string;
  announcementCtaUrl2?: string;
  announcementHeading3?: string;
  announcementText3?: string;
  announcementImage3?: string;
  announcementCta3?: string;
  announcementCtaUrl3?: string;
  aboutAuthor?: string;
  extraVideos?: { title?: string; url: string }[];
  featured: boolean;
  status?: string;
  userId?: string;
  createdAt: string;
  updatedAt?: string;
}

export type ListingType = "club" | "team" | "trainer" | "camp" | "guest" | "tournament" | "futsal" | "trip" | "marketplace" | "equipment" | "gear" | "books" | "showcase" | "player" | "podcast" | "fbgroup" | "instagrampage" | "tiktokpage" | "service" | "tryout" | "trainingapp" | "ebook" | "giveaway" | "blog" | "youtube" | "specialevent" | "recruiter" | "fundraiser" | "scrimmage" | "soccerbook" | "photovideo" | "consultant";

// ── Reviews ─────────────────────────────────────────────────
export type ReviewerRole = "Parent" | "Player" | "Coach" | "Other";
export type ReviewStatus = "pending" | "approved" | "rejected";

export interface Review {
  id: string;
  listingType: string;
  listingId: string;
  reviewerName: string;
  reviewerRole: ReviewerRole;
  rating: number;
  reviewText: string;
  status: ReviewStatus;
  createdAt: string;
  isInvited?: boolean;
}

export interface ReviewInvitation {
  id: string;
  listingType: string;
  listingId: string;
  email: string;
  name?: string;
  token: string;
  status: string;
  invitedBy: string;
  createdAt: string;
}

// ── Forum ───────────────────────────────────────────────────
export type ForumCategory = "Questions" | "Club Feedback" | "League Feedback" | "Training" | "College Recruiting" | "Recommendation" | "General";

export interface ForumTopic {
  id: string;
  title: string;
  slug: string;
  category: ForumCategory;
  body: string;
  userId: string;
  userName: string;
  viewCount: number;
  isPinned: boolean;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ForumComment {
  id: string;
  topicId: string;
  body: string;
  userId: string;
  userName: string;
  createdAt: string;
  updatedAt: string;
}
