"use client";

// Club crest with an initials fallback (Neil's rule: logos everywhere, initials when a club has no
// logo). With no src, or if the image fails to load, it shows the club's initials in a navy circle.
import { useState } from "react";

export function crestInitials(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w && !/^(fc|sc|the|of|and|soccer|club)$/i.test(w));
  const pick = words.length ? words : name.split(/\s+/);
  return pick.slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
}

export function ClubCrest({ src, name, size, className }: { src: string; name: string; size: number; className?: string }) {
  const [bad, setBad] = useState(!src);
  if (bad) {
    return (
      <span className={`cc-init${className ? ` ${className}` : ""}`} style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }} aria-hidden="true">
        {crestInitials(name)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={src} alt="" width={size} height={size} loading="lazy" decoding="async" onError={() => setBad(true)} />
  );
}
