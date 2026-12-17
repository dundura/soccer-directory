-- Player posts (Neil 2026-12-17): birth month next to the birth year, and the
-- parent/guardian email that contact messages go to.
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS birth_month TEXT;
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS contact_email TEXT;
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS parent_name TEXT;
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS player_name TEXT;
