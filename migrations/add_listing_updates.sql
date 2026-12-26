-- "Our Posts" on guest play listing pages (Neil 2026-12-26): short updates by the listing's owner.
CREATE TABLE IF NOT EXISTS listing_updates (
  id TEXT PRIMARY KEY,
  listing_kind TEXT NOT NULL CHECK (listing_kind IN ('post', 'opportunity')),
  listing_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  body TEXT NOT NULL,
  image TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS listing_updates_listing_idx ON listing_updates (listing_kind, listing_id, created_at DESC);

-- Hero photo position the owner drags to fit, e.g. '50% 30%' (Neil 2026-12-26). NULL = default (60% 30%).
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS hero_pos TEXT;
ALTER TABLE guest_opportunities ADD COLUMN IF NOT EXISTS hero_pos TEXT;
