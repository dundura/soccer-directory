-- Player posts: birth month next to the birth year (Neil 2026-12-17).
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS birth_month TEXT;
