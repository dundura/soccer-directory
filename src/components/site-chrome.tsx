"use client";

// Soccer Near Me site chrome: announcement banner, header, footer and the
// favicon/PWA head tags. Rendered by the root layout for every route EXCEPT the
// MyGuestPlayers segment (app/mgp/*, which myguestplayers.com is rewritten to),
// so on that host none of it is in the server-rendered HTML.
// The head tags are hoisted into <head> by React 19, unchanged from before.
import type { ReactNode } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import AnnouncementBanner from "@/components/announcement-banner";
import { SiteHeader } from "@/components/snm/site-header";
import { AmazonPicksStrip } from "@/components/amazon-picks-strip";

export const MGP_SEGMENT = "mgp";

export function SiteChrome({ children }: { children: ReactNode }) {
  const segment = useSelectedLayoutSegment();
  if (segment === MGP_SEGMENT) return <>{children}</>;
  return (
    <>
      <SnmHeadTags />
      {/* .snm-site scopes the redesign tokens (Geist headings, colours) to Soccer Near Me only. */}
      <div className="snm-site">
        <AnnouncementBanner />
        <SiteHeader />
        {children}
        <AmazonPicksStrip site="snm" />
        <Footer />
      </div>
    </>
  );
}

function SnmHeadTags() {
  return (
    <>
      <link rel="icon" href="/snm-icon.svg" type="image/svg+xml" />
      <link rel="icon" href="/snm-icon-512.png" sizes="512x512" type="image/png" />
      <link rel="manifest" href="/workout-manifest.json" />
      <meta name="theme-color" content="#0F3154" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      <meta name="apple-mobile-web-app-title" content="Anytime 15" />
      <link rel="apple-touch-icon" href="/icons/workout-192.png" />
    </>
  );
}

// ── Footer (redesign) ────────────────────────────────────────
const FOOTER_COLUMNS: { title: string; links: [string, string][] }[] = [
  { title: "Find soccer", links: [["Clubs", "/clubs"], ["Teams", "/teams"], ["Tryouts", "/tryouts"], ["Camps", "/camps"], ["Trainers", "/trainers"], ["Tournaments", "/tournaments"], ["Guest play", "https://myguestplayers.com/"]] },
  { title: "Explore", links: [["Rankings", "/rankings"], ["Club reviews", "/club-reviews"], ["Articles", "/blog"], ["Podcasts", "/podcasts"], ["Free resources", "/free"], ["Recommendations", "/shop"]] },
  { title: "Get involved", links: [["Get listed", "/get-listed"], ["Manage listings", "/dashboard"], ["Forum", "/forum"], ["Start a fundraiser", "/fundraiser"], ["Help center", "/faq"], ["Contact", "/contact"]] },
  { title: "Popular states", links: [["North Carolina", "/clubs?state=NC"], ["South Carolina", "/clubs?state=SC"], ["Virginia", "/clubs?state=VA"], ["Georgia", "/clubs?state=GA"], ["Texas", "/clubs?state=TX"]] },
];

function Footer() {
  return (
    <footer className="sn-footer">
      <div className="sn-wrap sn-foot">
        <div>
          <a className="sn-brand" href="/">
            <img src="/snm-logo.svg" width={197} height={36} alt="Soccer Near Me" className="sn-wordmark" />
          </a>
          <p>Helping families find youth soccer.</p>
          <p>
            <a href="https://www.anytime-soccer.com" target="_blank" rel="noopener">Anytime Soccer Training</a>
            <a href="https://www.anytime-soccer.com/podcast" target="_blank" rel="noopener">The Inside Scoop Podcast</a>
          </p>
        </div>
        {FOOTER_COLUMNS.map((col) => (
          <div key={col.title}>
            <h3>{col.title}</h3>
            {col.links.map(([label, href]) => <a key={href + label} href={href}>{label}</a>)}
          </div>
        ))}
      </div>
      <div className="sn-wrap sn-bottom">
        <span>© 2026 Soccer Near Me</span>
        <a href="/privacy">Privacy</a>
        <a href="/site-map">Site map</a>
        <a href="/terms">Terms</a>
        <a href="/contact">Contact</a>
      </div>
    </footer>
  );
}
