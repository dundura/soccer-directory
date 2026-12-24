// Player avatars (Neil 2026-12-23): a player post with no photo shows the male or female silhouette
// the poster picked. Neil (owner) asked that posts with no photo and no pick show the silhouette that
// matches the gender the poster gave on that same post (Boys -> male, Girls -> female). That is decided
// at render time only (nothing is written), so a later photo or avatar pick still wins.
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

/** The gender a poster gave on their own listing ("Boys"/"Male", "Girls"/"Female") -> avatar id; anything else -> undefined. */
export function avatarIdForGender(gender: unknown): MgpAvatarId | undefined {
  const g = typeof gender === "string" ? gender.trim().toLowerCase() : "";
  if (g === "boys" || g === "boy" || g === "male") return "male";
  if (g === "girls" || g === "girl" || g === "female") return "female";
  return undefined;
}

/** Player listing with no photo: the picked avatar, else the one matching the listing's own gender field. */
export function playerAvatarSrc(p: { avatarId?: unknown; gender?: unknown }): string | undefined {
  return mgpAvatarSrc(isMgpAvatarId(p.avatarId) ? p.avatarId : avatarIdForGender(p.gender));
}
