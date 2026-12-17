-- MyGuestPlayers Quick Posts: optional video link and up to 3 social links.
-- Idempotent. Until this runs, posts without links work as before and posts
-- with links get a "not switched on yet" message.
ALTER TABLE mgp_quick_posts ADD COLUMN IF NOT EXISTS video_url TEXT;
-- JSON array of up to 3 https URLs, e.g. ["https://www.instagram.com/club"]
ALTER TABLE mgp_quick_posts ADD COLUMN IF NOT EXISTS social_links TEXT;
