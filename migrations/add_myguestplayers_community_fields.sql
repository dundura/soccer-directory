-- Migration: MyGuestPlayers community listings (guest-play redesign)
-- NOT YET APPLIED. Needs Neil's approval before running against production.
-- All statements are additive and idempotent (ADD COLUMN IF NOT EXISTS); no data is changed.
-- Run this BEFORE merging the neil/myguestplayers-community branch: publishing a listing
-- writes these columns and fails until they exist. Pages that only read keep working without it.

-- Guest posts: structured fields for "player seeking a team" / "team seeking players" listings.
-- The listing type stays in the existing category column:
--   'Looking for Team'    = player seeking a team
--   'Looking for Players' = team seeking players
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS age_group TEXT;
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS gender TEXT;
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS location TEXT;
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS position TEXT;              -- optional; team posts: positions needed
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS event_name TEXT;            -- optional tournament / event
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS event_dates TEXT;           -- optional free-text dates
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS level TEXT;                 -- optional team / playing level
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS photos TEXT;                -- optional JSON array of uploaded image URLs
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS video_url TEXT;             -- optional highlight video link (http/https only)
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS original_post_url TEXT;     -- optional public original post (http/https only)
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS player_profile_id TEXT;     -- optional attached player_profiles.id (owner's own)

-- Guest opportunities (team listings): optional link to the original public post.
ALTER TABLE guest_opportunities ADD COLUMN IF NOT EXISTS original_post_url TEXT;

-- Player profiles: owner-controlled contact switch. Default true keeps every existing
-- profile contactable. When false the Contact parent/guardian button is grey and
-- disabled, and the contact APIs refuse the message.
ALTER TABLE player_profiles ADD COLUMN IF NOT EXISTS contact_available BOOLEAN NOT NULL DEFAULT true;
