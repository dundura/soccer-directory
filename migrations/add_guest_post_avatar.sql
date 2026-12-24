-- Player posts (Neil 2026-12-23): the male/female avatar picked when there is no photo.
-- NULL = no avatar (a photo, or an older post that keeps the default image until its next edit).
ALTER TABLE guest_posts ADD COLUMN IF NOT EXISTS avatar_id TEXT;
