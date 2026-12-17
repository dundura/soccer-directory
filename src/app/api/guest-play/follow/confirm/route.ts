import { NextResponse } from "next/server";
import { confirmFollow } from "@/lib/mgp-follows";

// Link from the follow confirmation email (double opt-in).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const slug = await confirmFollow(url.searchParams.get("token") || "");
  return NextResponse.redirect(new URL(slug ? `/guest-play/${slug}?follow=confirmed` : "/guest-play?follow=invalid", url), 303);
}
