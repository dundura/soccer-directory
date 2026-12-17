-- MyGuestPlayers Quick Post board (short "want ads").
-- Idempotent: safe to run more than once. NOT yet run on production (awaiting approval).
-- Until it runs, /quick-posts shows an empty board and posting/contacting says
-- "not switched on yet"; nothing else on the site changes.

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
