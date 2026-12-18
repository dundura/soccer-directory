// MyGuestPlayers look for the guest-play screens: clean white page, navy text,
// red primary actions. Shared by the board, post, team listing, profile and form.
import type { ReactNode } from "react";
import { HelpBubble } from "@/components/mgp/help-bubble";
import { MgpAccountLink } from "./mgp-account-link";
import { MgpMobileMenu } from "./mgp-mobile-menu";
import { MgpBoardLink } from "./mgp-host";
import { VideoEmbed } from "@/components/profile-ui";
import { isEmbeddableVideo } from "@/lib/video-embed";
import { isPlaceholderValue } from "@/lib/listing-text";

export const MGP_POST_HREF = "/guest-play/posts/new";

export const MGP_ASSETS = "/myguestplayers-assets";

/** Approved MyGuestPlayers logo (raster, never recreated). "ring" = the ring/community mark with the
 *  lettering (primary, used in the header); "wordmark" = the exact lettering only, for tight spaces.
 *  Fix the height via className; the width follows the aspect ratio (object-contain). */
export function MgpLogo({ className = "", variant = "ring" }: { className?: string; variant?: "ring" | "wordmark" }) {
  const img = variant === "wordmark"
    ? { src: "wordmark-exact.png", w: 1635, h: 245 }
    : { src: "homepage-ring-logo-header.png", w: 717, h: 144 };
  return (
    <img src={`${MGP_ASSETS}/brand/${img.src}`} alt="MyGuestPlayers" width={img.w} height={img.h}
      className={`w-auto max-w-full object-contain ${className}`} />
  );
}

function MgpHeader() {
  return (
    <div className="relative border-b border-gray-200 bg-white">
      <div className="max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between gap-4 h-16 sm:h-20">
          <MgpBoardLink href="/guest-play" className="min-w-0 shrink">
            <MgpLogo className="h-[34px] sm:h-[48px]" />
          </MgpBoardLink>
          <nav aria-label="Guest play" className="flex items-center gap-3 sm:gap-8 shrink-0">
            <a href="/browse" className="hidden md:inline text-[15px] font-bold text-primary hover:text-accent">Search</a>
            <a href="/tryouts" className="hidden md:inline text-[15px] font-bold text-primary hover:text-accent">Tryouts</a>
            <a href="/blog" className="hidden md:inline text-[15px] font-bold text-primary hover:text-accent">Blog</a>
            <span className="hidden md:inline"><MgpAccountLink /></span>
            <a href={MGP_POST_HREF} className="inline-flex items-center rounded-lg bg-accent px-3.5 sm:px-9 py-2.5 sm:py-3 text-sm sm:text-base font-bold text-white hover:bg-accent-hover transition-colors whitespace-nowrap">
              Post a listing
            </a>
            <MgpMobileMenu />
          </nav>
        </div>
      </div>
    </div>
  );
}

function MgpFooter() {
  return (
    <div className="w-full max-w-[1480px] mx-auto px-4 sm:px-6 lg:px-10">
      <div className="border-t border-gray-200 py-6 text-center text-[15px] text-primary">
        Powered by{" "}
        <a href="https://www.anytime-soccer.com" target="_blank" rel="noopener" className="font-bold text-accent hover:underline">
          Anytime Soccer Training
        </a>
      </div>
    </div>
  );
}

/** Page frame: MyGuestPlayers bar, white content area, "Powered by" footer. */
export function MgpPage({ children, width = "narrow", hero }: { children: ReactNode; width?: "narrow" | "wide"; hero?: ReactNode }) {
  return (
    <div className={`${hero ? "bg-[#F5F7FA]" : "bg-white"} min-h-screen flex flex-col`}>
      <MgpHeader />
      {hero}
      {hero ? (
        // Listing, post and profile pages: grey page > navy card > one white outlined card.
        <div className="flex-1 w-full max-w-[1000px] mx-auto px-4 sm:px-6 pt-4 pb-8 sm:pb-10">
          <div className="mgp-body-card rounded-2xl border border-[#E2E8F0] bg-white p-4 sm:p-8">{children}</div>
        </div>
      ) : (
        <div className={`flex-1 w-full mx-auto px-4 sm:px-6 ${width === "wide" ? "max-w-[1480px] lg:px-10" : "max-w-[1000px]"} py-6 sm:py-8`}>
          {children}
        </div>
      )}
      <MgpFooter />
      <HelpBubble />
    </div>
  );
}

/** Navy card at the top of listing, post and profile pages (back link, title, meta line,
 *  main action). Same width as the content column below, rounded, white page on both sides.
 *  Text on it: white title, white/80 secondary text. */
export function MgpHero({ children }: { children: ReactNode }) {
  return (
    <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6">
      <section className="mgp-hero rounded-2xl bg-primary text-white px-5 sm:px-8 pt-6 pb-8 sm:pt-8 sm:pb-11">{children}</section>
    </div>
  );
}

export function MgpBackLink({ href, children, tone = "default" }: { href: string; children: ReactNode; tone?: "default" | "light" }) {
  const color = tone === "light" ? "text-white/80 hover:text-white" : "text-accent";
  return (
    <MgpBoardLink href={href} className={`inline-flex items-center gap-2 text-[17px] font-bold ${color} hover:underline mb-5`}>
      <span aria-hidden="true">‹</span> {children}
    </MgpBoardLink>
  );
}

export function MgpEyebrow({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "light" }) {
  return <p className={`text-xs font-bold uppercase tracking-wide mb-1 ${tone === "light" ? "text-white/80" : "text-muted"}`}>{children}</p>;
}

/** Joins the present metadata values with " · " and drops empty ones. */
export function metaLine(parts: (string | undefined | null | false)[]): string {
  // Skips empty parts and placeholders such as "None" or "N/A".
  return parts.filter((p): p is string => typeof p === "string" && !isPlaceholderValue(p)).map((p) => p.trim()).join(" · ");
}

export function MgpButton({ href, children, disabled, disabledLabel }: { href: string; children: ReactNode; disabled?: boolean; disabledLabel?: string }) {
  const base = "inline-flex items-center justify-center rounded-lg px-6 py-3.5 text-base sm:text-[17px] font-bold whitespace-nowrap w-full sm:w-auto";
  if (disabled) {
    return (
      <button type="button" disabled aria-disabled="true" title={disabledLabel} className={`${base} bg-gray-300 text-gray-600 cursor-not-allowed`}>
        {children}
      </button>
    );
  }
  return (
    <a href={href} className={`${base} bg-accent text-white hover:bg-accent-hover transition-colors`}>
      {children}
    </a>
  );
}

const FACEBOOK_HOST = /(^|\.)(facebook\.com|fb\.com|fb\.me)$/i;

/** The poster's original post (e.g. Facebook), shown as the last entry of the details column. */
export function OriginalPostLink({ url }: { url?: string | null }) {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  let host = "";
  try { host = new URL(url).hostname; } catch { return null; }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 text-accent hover:underline">
      {FACEBOOK_HOST.test(host) ? "View on Facebook" : "View original post"} <span aria-hidden="true">↗</span>
    </a>
  );
}

export function PostPhotos({ photos, alt }: { photos?: string[]; alt: string }) {
  if (!photos || photos.length === 0) return null;
  return (
    <div className={`grid gap-3.5 ${photos.length === 1 ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
      {photos.map((url, i) => (
        <a key={url + i} href={url} target="_blank" rel="noopener" className="block overflow-hidden rounded-lg bg-gray-100">
          <img src={url} alt={`${alt}: photo ${i + 1}`} className="w-full aspect-[16/9] object-cover" loading="lazy" />
        </a>
      ))}
    </div>
  );
}

/** A highlight video: the embedded player when the link can play here, otherwise a plain
 *  outbound link. Never a play control without a real, playable video. */
export function MgpVideo({ url }: { url?: string | null }) {
  const safe = url && /^https?:\/\//i.test(url) ? url : null;
  if (!safe) return null;
  if (isEmbeddableVideo(safe)) return <VideoEmbed url={safe} />;
  // Say where the link goes (Neil 2026-12-17): "Watch highlight video on Instagram".
  let site = "";
  try {
    const h = new URL(safe).hostname.replace(/^www\./, "").toLowerCase();
    const names: Record<string, string> = { "instagram.com": "Instagram", "facebook.com": "Facebook", "fb.watch": "Facebook", "tiktok.com": "TikTok", "hudl.com": "Hudl", "veo.co": "Veo", "drive.google.com": "Google Drive", "x.com": "X", "twitter.com": "X" };
    site = names[h] || Object.entries(names).find(([d]) => h.endsWith("." + d))?.[1] || "";
  } catch { /* keep the plain label */ }
  return (
    <a href={safe} target="_blank" rel="noopener noreferrer nofollow ugc" className="inline-flex items-center gap-2 rounded-xl border-2 border-primary px-5 py-3 text-[17px] font-bold text-primary hover:bg-[#EAF1F8]">
      ▶ Watch highlight video{site ? ` on ${site}` : ""} <span aria-hidden="true">↗</span>
    </a>
  );
}

/** "International Trip" pill for listings abroad (Neil 2026-12-17). */
export function TripPill({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <span className={`mb-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-bold uppercase tracking-wide ${tone === "light" ? "bg-white/15 text-white" : "bg-[#EAF1F8] text-primary"}`}>
      <span aria-hidden="true">✈</span> International Trip
    </span>
  );
}

/** "Showcase" pill for showcase events (Neil 2026-12-17). */
export function ShowcasePill({ tone = "dark" }: { tone?: "dark" | "light" }) {
  return (
    <span className={`mb-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-bold uppercase tracking-wide ${tone === "light" ? "bg-white/15 text-white" : "bg-[#FDECEC] text-accent"}`}>
      <span aria-hidden="true">★</span> Showcase
    </span>
  );
}

/** Tryouts are created on Soccer Near Me (the directory) and shown on both sites (Neil 2026-12-17). */
export const SNM_POST_TRYOUT_URL = "https://www.soccer-near-me.com/dashboard?type=tryout";
export function TryoutNote({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col gap-3 rounded-xl border border-gray-200 bg-[#EAF1F8] p-4 sm:flex-row sm:items-center sm:justify-between ${className}`}>
      <p className="text-[15px] text-primary">
        <span className="font-bold">Holding tryouts?</span> Post them on Soccer Near Me. They show here too.
      </p>
      <a href={SNM_POST_TRYOUT_URL} className="shrink-0 rounded-md bg-primary px-4 py-2.5 text-center text-[15px] font-bold text-white hover:bg-primary/90">Post a tryout ›</a>
    </div>
  );
}

/** Listing text with web addresses made clickable (www.x.com or https://...), opened in a new tab (Neil 2026-12-17). */
export function LinkedText({ text }: { text: string }) {
  const parts = text.split(/((?:https?:\/\/|www\.)[^\s<>()]+[^\s<>().,!?;:'"])/gi);
  return (
    <>
      {parts.map((p, i) => i % 2 === 1
        ? <a key={i} href={/^https?:\/\//i.test(p) ? p : `https://${p}`} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-accent underline underline-offset-2 hover:text-primary break-words">{p.replace(/^https?:\/\//i, "")}</a>
        : p)}
    </>
  );
}

/** A team's website link: shows the site name, opens in a new tab (Neil 2026-12-17). */
export function WebsiteLink({ url }: { url?: string | null }) {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  let host = "";
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { return null; }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 text-accent hover:underline break-all">
      {host} <span aria-hidden="true">↗</span>
    </a>
  );
}
