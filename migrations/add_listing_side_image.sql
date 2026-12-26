-- Listing pages (Neil 2026-12-26): the owner's own image above the details side card.
-- NULL = none set; the page shows the MyGuestPlayers branded tile instead.
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS side_image TEXT;
ALTER TABLE guest_opportunities ADD COLUMN IF NOT EXISTS side_image TEXT;
-- Guest opportunities get a public website link in the side card (team posts already have website_url).
ALTER TABLE guest_opportunities ADD COLUMN IF NOT EXISTS website_url TEXT;
