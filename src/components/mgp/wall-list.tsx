"use client";
// Sign-up wall for a server-rendered card grid (Neil 2026-12-25: "and all the tournaments and camps"): the first 3
// cards, then 2 faded ones behind "Sign up free to see all N <noun>." Unlocked (confirmed email or signed in): all.
import type { ReactNode } from "react";
import { SignupWall, useSignupWall } from "./guest-guide";

export function WallList({ items, noun, className }: { items: ReactNode[]; noun: string; className: string }) {
  const { unlocked } = useSignupWall();
  if (unlocked || items.length <= 3) return <div className={className}>{items}</div>;
  return (
    <>
      <div className={className}>{items.slice(0, 3)}</div>
      <div className="relative mt-6">
        <div className={`${className} sw-behind`} aria-hidden="true" inert>{items.slice(3, 6)}</div>
        <SignupWall total={items.length} noun={noun} />
      </div>
    </>
  );
}
