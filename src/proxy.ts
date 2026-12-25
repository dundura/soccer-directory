// Soccer Near Me is part of MyGuestPlayers now (Neil approved 2026-12-25): soccer-near-me.com pages 301
// to the same path on myguestplayers.com with the query kept. API routes, form posts, static files and
// robots.txt are still served on the old host. Rules and exceptions: src/lib/snm-merge-redirects.ts.
import { NextResponse, type NextRequest } from "next/server";
import { mergeRedirect } from "@/lib/snm-merge-redirects";

export function proxy(request: NextRequest) {
  const host = request.headers.get("host") || request.nextUrl.host;
  const r = mergeRedirect(host, request.method, request.nextUrl.pathname, request.nextUrl.search);
  if (!r) return NextResponse.next();
  const location = r.location.startsWith("/") ? new URL(r.location, request.nextUrl.origin).toString() : r.location;
  return NextResponse.redirect(location, r.status);
}

export const config = {
  // Skip API routes, Next internals and image optimization; everything else is checked (cheap).
  matcher: ["/((?!api/|_next/static|_next/image|_next/data).*)"],
};
