// MyGuestPlayers look for the guest-play screens: clean white page, navy text,
// red primary actions. Shared by the board, post, team listing, profile and form.
import type { ReactNode } from "react";
import { HelpBubble } from "@/components/mgp/help-bubble";
import { MgpSiteFooter } from "./mgp-footer";
import { ClubGuideCard, GuestGuideCard } from "./guest-guide";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";
import { MgpHeader } from "./mgp-header";
import "./mgp-site.css";
import { MgpBoardLink } from "./mgp-host";
import { HeroPhotoMover } from "./hero-photo-mover";
import { VideoEmbed } from "@/components/profile-ui";
import { isEmbeddableVideo } from "@/lib/video-embed";
import { isPlaceholderValue } from "@/lib/listing-text";
import { Anton } from "next/font/google";

// Display font of the approved listing design (Player-Listing-Square, Neil 2026-12-26): hero name and section headings.
const anton = Anton({ weight: "400", subsets: ["latin"], display: "swap", variable: "--mg-display" });
/** The display font's CSS variable class, for directory pages framed by SiteChrome (OrgProfile). */
export const MGP_DISPLAY_FONT = anton.variable;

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

// "Powered by Anytime Soccer Training" footer removed (Neil 2026-12-18).

/** Page frame (redesign, Neil 2026-12-19): white header, light page, white footer with alerts and contact.
 *  bare: the page draws its own full-width sections (home, browse, tryouts). hero: listing, post and
 *  profile pages get a navy banner on top and one white card below. */
/** side: listing pages (Neil 2026-12-26): the key details and Contact sit right under the hero on the right,
 *  the content on the left; on phones the side comes first. top: a slim line above both (back link, owner links). */
/** sideImage: the owner's image (or the branded tile) above the side card (Neil 2026-12-26). */
export function MgpPage({ children, width = "narrow", hero, bare = false, side, top, sideImage }: { children: ReactNode; width?: "narrow" | "wide"; hero?: ReactNode; bare?: boolean; side?: ReactNode; top?: ReactNode; sideImage?: ReactNode }) {
  return (
    <div className={`mgpx ${anton.variable}`}>
      <a className="mg-skip" href="#mg-main">Skip to content</a>
      <MgpHeader />
      <div id="mg-main" className="mg-main" tabIndex={-1}>
        {bare ? children : hero ? (
          <>
            {hero}
            <div className="mg-wrap mg-dbody">
              {top && <div className="mg-dtop">{top}</div>}
              {side ? (
                /* Approved design (Neil 2026-12-26): one card on the left (image on top, icon rows, button),
                   the content plain on the page on the right. Phones: the card, then the content. */
                <div className="mg-split">
                  <aside className="mg-sidecol mg-lcard" aria-label="Details">
                    {sideImage}
                    <div className="mg-side">{side}</div>
                  </aside>
                  <div className="mg-dmain">{children}</div>
                </div>
              ) : (
                <div className="mgp-body-card mg-panel mg-dcard">{children}</div>
              )}
            </div>
          </>
        ) : (
          <div className={`mg-wrap mg-page ${width === "narrow" ? "max-w-[1000px]" : ""}`}>{children}</div>
        )}
      </div>
      {/* "Free guide" cards: guest play pages / club pages only (src/lib/mgp-guide/routes.ts). */}
      <GuestGuideCard />
      <ClubGuideCard />
      <AmazonPicksStrip site="mgp" />
      <MgpSiteFooter />
      <HelpBubble />
    </div>
  );
}

/** Navy banner at the top of listing, post and profile pages (back link, title, meta line, main
 *  action), full width with the photo fading in on the right. Text on it stays white. */
export function MgpHero({ children }: { children: ReactNode }) {
  return (
    <section className="mgp-hero mg-dhero">
      <div className="mg-wrap mg-dhero-inner">{children}</div>
    </section>
  );
}

/** The one hero for guest play list and listing pages (Neil 2026-12-26): short navy band, title on the left,
 *  a photo on the right that fades in from solid navy (no hard edge). Title only. */
/** pic: the listing's square profile picture (club logo or player photo), left of the name (Neil 2026-12-26). */
/** sub: the location, on a smaller second line under the name (Neil 2026-12-26). */
/** imagePos: the owner's saved photo position ("X% Y%"). move: lets the listing's owner drag the photo to fit. */
export function MgpTitleHero({ title, image = "/myguestplayers-assets/v2/hero.webp", pic, sub, imagePos, move }: { title: ReactNode; image?: string; pic?: string; sub?: ReactNode; imagePos?: string; move?: { ownerId: string | null | undefined; kind: "post" | "opportunity"; id: string } }) {
  return (
    <section className="mg-thero">
      {move ? <HeroPhotoMover src={image} pos={imagePos} {...move} /> : (
        <div className="mg-thero-img" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" fetchPriority="high" decoding="async" style={imagePos ? { objectPosition: imagePos } : undefined} />
        </div>
      )}
      <div className="mg-wrap mg-thero-inner">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {pic ? <img className="mg-thero-pic" src={pic} alt="" decoding="async" /> : null}
        <div className="mg-thero-txt">
          <h1>{typeof title === "string" && /\.$/.test(title) ? <>{title.slice(0, -1)}<span className="mg-dot">.</span></> : title}</h1>
          {sub ? <p className="mg-thero-loc">{sub}</p> : null}
        </div>
      </div>
    </section>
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
export function OriginalPostLink({ url, by }: { url?: string | null; by?: string | null }) {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  let host = "";
  try { host = new URL(url).hostname; } catch { return null; }
  return (
    <>
      <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-2 text-accent hover:underline">
        {FACEBOOK_HOST.test(host) ? "View on Facebook" : "View original post"} <span aria-hidden="true">↗</span>
      </a>
      {/* Who posted it in the group, so the poster can be found (Neil 2026-12-20). */}
      {by && <span className="mt-1 block text-[15px] font-semibold text-muted">Posted by {by}</span>}
    </>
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
export const SNM_POST_TRYOUT_URL = "https://myguestplayers.com/dashboard?type=tryout";
export function TryoutNote({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-col gap-3 rounded-xl border border-gray-200 bg-[#EAF1F8] p-4 sm:flex-row sm:items-center sm:justify-between ${className}`}>
      <p className="text-[15px] text-primary">
        <span className="font-bold">Holding tryouts?</span> Post them from your account. They show here too.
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
