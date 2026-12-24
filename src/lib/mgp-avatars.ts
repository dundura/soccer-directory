// Player avatars (Neil 2026-12-23): a player post with no photo shows the male or female silhouette
// the poster picked. The id only names the artwork; it never sets or reads the player's gender.
export const MGP_AVATAR_IDS = ["male", "female"] as const;
export type MgpAvatarId = (typeof MGP_AVATAR_IDS)[number];

export function isMgpAvatarId(v: unknown): v is MgpAvatarId {
  return typeof v === "string" && (MGP_AVATAR_IDS as readonly string[]).includes(v);
}

/** Listing (WebP) or alternate export (PNG) path for an avatar id, else undefined. */
export function mgpAvatarSrc(id: unknown, format: "webp" | "png" = "webp"): string | undefined {
  return isMgpAvatarId(id) ? `/myguestplayers-assets/avatars/${id}.${format}` : undefined;
}

/** A photo we stored ourselves (the upload route's CDN), not an arbitrary link or path. */
export function isOwnUploadUrl(v: unknown): v is string {
  if (typeof v !== "string") return false;
  const base = (process.env.CLOUDFRONT_URL || "https://d2vm0l3c6tu9qp.cloudfront.net").replace(/\/$/, "");
  return v.startsWith(`${base}/soccer-directory/`) && /^[\w./:-]+$/.test(v) && !v.includes("..");
}
