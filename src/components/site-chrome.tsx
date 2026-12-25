"use client";

// Site chrome for every route outside the MyGuestPlayers segment (app/mgp/*, which has its own MgpPage frame).
// Soccer Near Me merged into MyGuestPlayers (Neil approved 2026-12-25): soccer-near-me.com pages 301 to
// myguestplayers.com (src/proxy.ts), and the former Soccer Near Me sections (clubs, teams, rankings,
// trainers, camps, fundraisers, media, futsal ...) render here with the MyGuestPlayers header, footer,
// help bubble and icons. The page content keeps its own look: .snm-site still scopes the sn- tokens.
import type { ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";
import { MgpHeader } from "@/components/mgp/mgp-header";
import { MgpSiteFooter } from "@/components/mgp/mgp-footer";
import { HelpBubble } from "@/components/mgp/help-bubble";
import { MgpHostProvider } from "@/components/mgp/mgp-host";
import { ClubGuideCard, ClubGuidePopup, FutsalGuideCard, FutsalGuidePopup, SignupWallHost } from "@/components/mgp/guest-guide";
import "@/components/mgp/mgp-site.css";

export const MGP_SEGMENT = "mgp";

export function SiteChrome({ children }: { children: ReactNode }) {
  const segment = useSelectedLayoutSegment();
  if (segment === MGP_SEGMENT) return <>{children}</>;
  return (
    <MgpHostProvider>
      <MgpHeadTags workout={segment === "workout"} />
      <div className="mgpx">
        <a className="mg-skip" href="#mg-main">Skip to content</a>
        <MgpHeader />
        <div id="mg-main" className="mg-main snm-site" tabIndex={-1}>{children}</div>
        {/* "Find Your Club" free guide: club profile pages only (/clubs/<slug>, src/lib/mgp-guide/routes.ts). */}
        <ClubGuideCard />
        {/* "Top Youth Futsal Clubs" free guide: futsal pages only (/futsal, /futsal/<slug>). */}
        <FutsalGuideCard />
        <AmazonPicksStrip site="mgp" />
        <MgpSiteFooter />
        <HelpBubble />
      </div>
      <ClubGuidePopup />
      <SignupWallHost />
      <FutsalGuidePopup />
    </MgpHostProvider>
  );
}

const ICONS = "/myguestplayers-assets/icons";

// The MyGuestPlayers icons (app/mgp/layout.tsx sets the same ones through metadata for its pages).
// /workout keeps its PWA manifest (the Anytime 15 workout app), so only that page gets it.
function MgpHeadTags({ workout }: { workout: boolean }) {
  return (
    <>
      {workout && (
        <>
          <link rel="manifest" href="/workout-manifest.json" />
          <meta name="mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
          <meta name="apple-mobile-web-app-title" content="Anytime 15" />
        </>
      )}
      <link rel="icon" href={`${ICONS}/favicon.svg`} type="image/svg+xml" />
      <link rel="icon" href={`${ICONS}/favicon-32x32.png`} sizes="32x32" type="image/png" />
      <link rel="apple-touch-icon" href={workout ? "/icons/workout-192.png" : `${ICONS}/apple-touch-icon.png`} sizes={workout ? undefined : "180x180"} />
      <meta name="theme-color" content="#0F3154" />
    </>
  );
}
