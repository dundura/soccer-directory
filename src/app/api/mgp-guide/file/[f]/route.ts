import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import {
  PROREL_ACCESS_COOKIE, PROREL_FILES, PROREL_READ_PATH, PROREL_SIGNUP_PATH, isProRelFile, prorelCookieOk, readProrelAccessToken,
} from "@/lib/mgp-guide/prorel/access";

export const dynamic = "force-dynamic";

// The pro/rel ebook PDFs (guide, summary, faq), gated (src/lib/mgp-guide/prorel/access.ts). The files live in
// private/prorel/, not public/.
//   unlock cookie on this device -> the PDF
//   a good ?k= from the email     -> the read page's "Enter your email to open." step, which comes back here
//   anything else                 -> the sign-up page
export async function GET(req: Request, ctx: { params: Promise<{ f: string }> }) {
  const { f } = await ctx.params;
  if (!isProRelFile(f)) return new NextResponse("Not found", { status: 404 });
  const url = new URL(req.url);
  const cookie = req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${PROREL_ACCESS_COOKIE}=([^;]+)`))?.[1];
  if (!prorelCookieOk(cookie ? decodeURIComponent(cookie) : null)) {
    const k = url.searchParams.get("k");
    const to = readProrelAccessToken(k)
      ? `${PROREL_READ_PATH}?k=${encodeURIComponent(k!)}&f=${f}`
      : PROREL_SIGNUP_PATH;
    return NextResponse.redirect(new URL(to, url.origin), 303);
  }
  const { file, name } = PROREL_FILES[f];
  const body = await readFile(path.join(process.cwd(), "private/prorel", file));
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${name}"`,
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
    },
  });
}
