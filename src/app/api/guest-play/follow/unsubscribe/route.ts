import { NextResponse } from "next/server";
import { unsubscribeFollow } from "@/lib/mgp-follows";

// Unsubscribe link in every follow email.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = await unsubscribeFollow(url.searchParams.get("token") || "");
  return NextResponse.redirect(new URL(slug ? `/guest-play/${slug}?follow=unsubscribed` : "/guest-play?follow=invalid", url), 303);
}
