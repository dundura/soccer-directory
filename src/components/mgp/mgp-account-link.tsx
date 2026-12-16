"use client";

import { useSession } from "next-auth/react";

// "Sign in" in the MyGuestPlayers bar. Only shown on myguestplayers.com (mgp-only):
// on soccer-near-me.com the site header above already has the account menu.
export function MgpAccountLink() {
  const { status } = useSession();
  const signedIn = status === "authenticated";
  return (
    <a href="/dashboard" className="mgp-only whitespace-nowrap text-sm sm:text-[15px] font-bold text-primary hover:text-accent">
      {signedIn ? "My account" : "Sign in"}
    </a>
  );
}
