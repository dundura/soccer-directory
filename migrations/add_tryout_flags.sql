-- Tryouts as events (Neil 2026-12-17): a team event or team post can be a tryout for
-- permanent roster spots instead of a guest player call. Tryouts list on /tryouts.
ALTER TABLE guest_opportunity_events ADD COLUMN IF NOT EXISTS is_tryout BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS is_tryout BOOLEAN NOT NULL DEFAULT false;
