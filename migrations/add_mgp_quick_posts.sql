-- MyGuestPlayers: Quick Post board (short "want ads"), several events per team/club
-- listing, and "Notify me of future events" follows.
-- Idempotent: safe to run more than once. NOT yet run on production (awaiting approval).
-- Until it runs, /quick-posts shows an empty board and posting/contacting says
-- "not switched on yet"; listings show their single event from their own columns;
-- Follow says "not switched on yet". Nothing else on the site changes.

CREATE TABLE IF NOT EXISTS mgp_quick_posts (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL,                 -- poster (or the admin who added it)
  message           TEXT NOT NULL,                 -- plain text, max 500 chars (enforced in the API)
  title             TEXT NOT NULL,                 -- first line of the message, max 100 chars
  poster_kind       TEXT NOT NULL CHECK (poster_kind IN ('team', 'player')),  -- team looking for players / player (parent) looking for a team
  gender            TEXT,
  ages              TEXT NOT NULL DEFAULT '',      -- comma-separated age groups / birth years
  states            TEXT NOT NULL,                 -- comma-separated full state names, at least one
  city              TEXT,
  event_dates       TEXT,
  team_name         TEXT,
  added_by_admin    BOOLEAN NOT NULL DEFAULT false,
  original_post_url TEXT,                          -- admin add-on-behalf only
  expires_at        TIMESTAMPTZ NOT NULL,          -- 30 days after posting, or the end of the event
  filled_at         TIMESTAMPTZ,
  deleted_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS mgp_quick_posts_live_idx ON mgp_quick_posts (created_at DESC)
  WHERE deleted_at IS NULL AND filled_at IS NULL;
CREATE INDEX IF NOT EXISTS mgp_quick_posts_user_idx ON mgp_quick_posts (user_id);

-- One row per "Contact" message sent (for "N people reached out" and rate limits).
-- The message itself is only emailed; no message text or email address is stored here.
CREATE TABLE IF NOT EXISTS mgp_quick_post_contacts (
  id             TEXT PRIMARY KEY,
  post_id        TEXT NOT NULL,
  sender_user_id TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS mgp_quick_post_contacts_post_idx ON mgp_quick_post_contacts (post_id);
CREATE INDEX IF NOT EXISTS mgp_quick_post_contacts_sender_idx ON mgp_quick_post_contacts (sender_user_id, created_at);

-- ── Several events on one team/club listing ────────────────────────────────
-- A listing with no rows here is shown as one event built from its own columns
-- (tournament, dates, age_group, ...), so existing listings need no data rewrite.
-- When rows exist, the listing's own columns are kept in step with the first open event.
CREATE TABLE IF NOT EXISTS guest_opportunity_events (
  id                TEXT PRIMARY KEY,
  opportunity_id    TEXT NOT NULL,
  event_name        TEXT NOT NULL,
  start_date        DATE,
  end_date          DATE,
  dates_text        TEXT,                      -- free-text dates carried over from older listings
  age_groups        TEXT NOT NULL DEFAULT '',  -- comma-separated
  gender            TEXT,
  city              TEXT,                      -- NULL = the listing's city
  state             TEXT,                      -- NULL = the listing's state
  level             TEXT,                      -- NULL = the listing's level
  positions_needed  TEXT,
  original_post_url TEXT,
  status            TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'filled')),
  sort_order        INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS guest_opportunity_events_listing_idx ON guest_opportunity_events (opportunity_id, sort_order);

-- "Request to play" counted per event (NULL for single-event listings and older rows).
ALTER TABLE guest_play_requests ADD COLUMN IF NOT EXISTS event_id TEXT;
CREATE INDEX IF NOT EXISTS guest_play_requests_event_idx ON guest_play_requests (event_id) WHERE event_id IS NOT NULL;

-- ── "Notify me of future events": follows of a team/club listing ───────────
-- Signed-in users are confirmed at once; signed-out sign-ups confirm by email
-- (same double opt-in as area alerts). Nothing is emailed while MGP_ALERTS_SEND is off.
CREATE TABLE IF NOT EXISTS mgp_listing_follows (
  id                TEXT PRIMARY KEY,
  opportunity_id    TEXT NOT NULL,
  email             TEXT NOT NULL,
  user_id           TEXT,
  confirm_token     TEXT NOT NULL UNIQUE,
  unsubscribe_token TEXT NOT NULL UNIQUE,
  confirmed_at      TIMESTAMPTZ,
  unsubscribed_at   TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS mgp_listing_follows_one_idx ON mgp_listing_follows (opportunity_id, lower(email));
CREATE INDEX IF NOT EXISTS mgp_listing_follows_user_idx ON mgp_listing_follows (user_id) WHERE user_id IS NOT NULL;
