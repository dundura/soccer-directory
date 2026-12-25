// MyGuestPlayers segment: the internal rewrite target for myguestplayers.com (see
// next.config.ts). The root layout renders no Soccer Near Me header/footer/head tags
// here, and this layout supplies the MyGuestPlayers icons and default share metadata.
// Pages re-use the /guest-play and /players page components; only metadata differs.
import type { Metadata } from "next";
import { MgpHostProvider } from "@/components/mgp/mgp-host";
import { ClubGuidePopup, GuestGuidePopup, SignupWallHost } from "@/components/mgp/guest-guide";
import { MGP_ORIGIN, MGP_TAGLINE, mgpOgImage } from "@/lib/mgp-metadata";

const ICONS = "/myguestplayers-assets/icons";

export const metadata: Metadata = {
  metadataBase: new URL(MGP_ORIGIN),
  title: "Find a team. Find a guest player. | MyGuestPlayers",
  description: MGP_TAGLINE,
  applicationName: "MyGuestPlayers",
  // Google Search Console: myguestplayers.com property (2026-12-20). Keep the tag, or the property unverifies.
  verification: { google: "rm_Zsy1W9g5YuwdoOpIdgM6w3JR9wlFcC-0EdzqeSqw" },
  icons: {
    icon: [
      { url: `${ICONS}/favicon.svg`, type: "image/svg+xml" },
      { url: `${ICONS}/favicon-32x32.png`, type: "image/png", sizes: "32x32" },
      { url: `${ICONS}/favicon-16x16.png`, type: "image/png", sizes: "16x16" },
    ],
    shortcut: `${ICONS}/favicon.ico`,
    apple: { url: `${ICONS}/apple-touch-icon.png`, sizes: "180x180" },
  },
  openGraph: { siteName: "MyGuestPlayers", type: "website", images: [mgpOgImage("mgp", "home")] },
  twitter: { card: "summary_large_image", images: [mgpOgImage("mgp", "home").url] },
};

export default function MgpLayout({ children }: { children: React.ReactNode }) {
  // "Get the free guide" popups: guest play pages and club pages, one per page (src/lib/mgp-guide/routes.ts).
  return <MgpHostProvider>{children}<GuestGuidePopup /><ClubGuidePopup /><SignupWallHost /></MgpHostProvider>;
}
