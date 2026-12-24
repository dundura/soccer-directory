-- "Find my best fit" wizard on the MyGuestPlayers reference guides (Neil 2026-12-24).
-- One row per "Get all 10 by email" request (double opt-in: the list is sent after confirmed_at is set).
-- Idempotent. Also created automatically on first use (ensureBestFitTable in src/lib/best-fit/requests.ts).
-- Until it runs, the wizard and the results page work as normal and the email form says
-- "not switched on yet". Nothing else on the site changes.

CREATE TABLE IF NOT EXISTS best_fit_requests (
  id                   TEXT PRIMARY KEY,
  email                TEXT NOT NULL,                 -- lower-cased
  first_name           TEXT NOT NULL DEFAULT '',
  guide                TEXT NOT NULL,                 -- ecnl | mls | world | ... (src/lib/best-fit/shared.ts GUIDES)
  from_slug            TEXT,                          -- the page the wizard was opened on
  answers              JSONB NOT NULL,                -- { g, by, loc, lvl, tr }
  matches              JSONB NOT NULL,                -- the top 10 shown/emailed, as computed at request time
  notes                JSONB NOT NULL DEFAULT '[]',
  ip_hash              TEXT,                          -- salted hash, only for rate limiting
  confirm_sends        INTEGER NOT NULL DEFAULT 1,
  last_confirm_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmed_at         TIMESTAMPTZ,
  list_sent_at         TIMESTAMPTZ,
  unsubscribed_at      TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS best_fit_requests_email_idx ON best_fit_requests (email, created_at DESC);
CREATE INDEX IF NOT EXISTS best_fit_requests_ip_idx ON best_fit_requests (ip_hash, created_at DESC);
