-- MyGuestPlayers: Filled / end date, request counts, area alert sign-ups, admin quick-add.
-- Idempotent: safe to run more than once. NOT yet run on production (awaiting approval).
-- Until it runs, the site keeps working: these features stay hidden or return a clear
-- "not available yet" message.

-- A) Filled + end date
ALTER TABLE guest_opportunities ADD COLUMN IF NOT EXISTS filled_at TIMESTAMPTZ;
ALTER TABLE guest_posts        ADD COLUMN IF NOT EXISTS filled_at TIMESTAMPTZ;
ALTER TABLE guest_posts        ADD COLUMN IF NOT EXISTS ends_at   DATE;

-- F) Posts added by an admin on the poster's behalf (shown as "Added by MyGuestPlayers")
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS added_by_admin BOOLEAN NOT NULL DEFAULT false;

-- C) One row per "Request to play" sent (no personal data stored here; the request itself
--    is still only emailed). Used for "N players have requested to play".
CREATE TABLE IF NOT EXISTS guest_play_requests (
  id           TEXT PRIMARY KEY,
  listing_kind TEXT NOT NULL CHECK (listing_kind IN ('opportunity', 'post')),
  listing_slug TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS guest_play_requests_listing_idx ON guest_play_requests (listing_kind, listing_slug);

-- E) Area alert sign-ups (double opt-in; nothing is emailed until MGP_ALERTS_SEND=true)
CREATE TABLE IF NOT EXISTS mgp_alert_subscriptions (
  id                TEXT PRIMARY KEY,
  email             TEXT NOT NULL,
  user_id           TEXT,
  listing_kind      TEXT NOT NULL CHECK (listing_kind IN ('team', 'player', 'both')),
  age_groups        TEXT NOT NULL DEFAULT '',   -- comma-separated; empty = any age group
  gender            TEXT,                       -- NULL = any
  state             TEXT NOT NULL,
  city              TEXT,                       -- NULL = anywhere in the state
  confirm_token     TEXT NOT NULL UNIQUE,
  unsubscribe_token TEXT NOT NULL UNIQUE,
  confirmed_at      TIMESTAMPTZ,
  unsubscribed_at   TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS mgp_alert_subscriptions_match_idx ON mgp_alert_subscriptions (lower(state)) WHERE confirmed_at IS NOT NULL AND unsubscribed_at IS NULL;
