"use client";
// Phone menu (Neil 2026-12-17: "the menu on the mobile is too crowded"): one ☰ button that opens
// Search, Tryouts and My account / Sign in. Post a listing stays as the red button next to it.
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useIsMgpHost } from "./mgp-host";

export function MgpMobileMenu() {
  const [open, setOpen] = useState(false);
  const { status } = useSession();
  const onMgpHost = useIsMgpHost();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const link = "block px-5 py-3.5 text-[17px] font-bold text-primary hover:bg-[#EAF1F8]";
  return (
    <div className="md:hidden">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={open ? "Close menu" : "Menu"}
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-[22px] leading-none text-primary">
        {open ? "×" : "☰"}
      </button>
      {open && (<>
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
        <nav aria-label="Menu" className="absolute right-4 top-[60px] z-50 w-[220px] overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-[0_12px_30px_rgba(15,38,66,0.18)]">
          <a href="/browse" className={link}>Search</a>
          <a href="/tryouts" className={`${link} border-t border-gray-100`}>Tryouts</a>
          <a href="/blog" className={`${link} border-t border-gray-100`}>Blog</a>
          {onMgpHost && <a href="/dashboard" className={`${link} border-t border-gray-100`}>{status === "authenticated" ? "My account" : "Sign in"}</a>}
        </nav>
      </>)}
    </div>
  );
}
