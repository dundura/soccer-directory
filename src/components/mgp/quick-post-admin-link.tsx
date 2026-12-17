"use client";

import { useSession } from "next-auth/react";

/** Admins only: add a Quick Post on someone's behalf. */
export function QuickPostAdminLink() {
  const { data: session } = useSession();
  if ((session?.user as { role?: string } | undefined)?.role !== "admin") return null;
  return <a href="/quick-posts/new?admin=1" className="text-sm font-bold text-primary hover:text-accent">Add a Quick Post for someone</a>;
}
