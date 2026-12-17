"use client";

import { useSession } from "next-auth/react";
import { useIsMgpHost } from "./mgp-host";

// "Sign in" in the MyGuestPlayers bar, shown only on myguestplayers.com.
// On soccer-near-me.com the site header above already has the account menu.
export function MgpAccountLink() {
  const { status } = useSession();
  const onMgpHost = useIsMgpHost();
  if (!onMgpHost) return null;
  return (
    <a href="/dashboard" className="whitespace-nowrap text-sm sm:text-[15px] font-bold text-primary hover:text-accent">
      {status === "authenticated" ? "My account" : "Sign in"}
    </a>
  );
}

/** "Quick add" for admins (Add listing for someone), on both hosts. */
export function MgpAdminLink() {
  const { data: session } = useSession();
  if ((session?.user as { role?: string } | undefined)?.role !== "admin") return null;
  return (
    <a href="/guest-play/admin/quick-add" className="whitespace-nowrap text-sm sm:text-[15px] font-bold text-primary hover:text-accent">Quick add</a>
  );
}
