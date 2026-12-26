// Client-safe paths of the pro/rel ebook files. The cover and fonts are public (public/guides/prorel/); the 3 PDFs are
// gated (private/prorel/, served by /api/mgp-guide/file/<f> to a device with the unlock cookie: mgp-guide/prorel/access.ts).
export const PROREL_DIR = "/guides/prorel";
export const PROREL_PDF = "/api/mgp-guide/file/guide";
export const PROREL_SUMMARY_PDF = "/api/mgp-guide/file/summary";
export const PROREL_FAQ_PDF = "/api/mgp-guide/file/faq";
export const PROREL_COVER = `${PROREL_DIR}/cover.jpg`;
