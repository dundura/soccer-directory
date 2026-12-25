import type { Metadata } from "next";
import AuthProvider from "@/components/session-provider";
import { SiteChrome } from "@/components/site-chrome";
import "./globals.css";

// Soccer Near Me merged into MyGuestPlayers (2026-12-25): every page is on myguestplayers.com now.
// "Find soccer near you" stays as the directory's section name and in titles.
export const metadata: Metadata = {
  metadataBase: new URL("https://myguestplayers.com"),
  title: "Find Soccer Near You: Youth Clubs, Teams, Camps & Trainers | MyGuestPlayers",
  description: "Find youth soccer near you: clubs, teams, tryouts, camps, trainers, tournaments, rankings and guest player spots. Powered by Anytime Soccer Training.",
  keywords: "youth soccer, soccer near me, soccer teams, soccer clubs, soccer camps, private soccer trainer, guest player, ECNL, MLS Next",
  applicationName: "MyGuestPlayers",
  openGraph: {
    title: "Find Soccer Near You | MyGuestPlayers",
    description: "Find youth soccer near you: clubs, teams, tryouts, camps, trainers, tournaments, rankings and guest player spots.",
    siteName: "MyGuestPlayers",
    images: [{ url: "https://myguestplayers.com/myguestplayers-assets/social/og-home.jpg", width: 1200, height: 630, type: "image/jpeg" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Find Soccer Near You | MyGuestPlayers",
    description: "Find youth soccer near you: clubs, teams, tryouts, camps, trainers, tournaments, rankings and guest player spots.",
    images: ["https://myguestplayers.com/myguestplayers-assets/social/og-home.jpg"],
  },
  // Both Search Console properties: myguestplayers.com (also set in app/mgp/layout.tsx) and the old
  // soccer-near-me.com tag, kept so nothing that checks it breaks during the change of address.
  verification: {
    google: ["rm_Zsy1W9g5YuwdoOpIdgM6w3JR9wlFcC-0EdzqeSqw", "x81LGGZFw2fYxi9m7wUWT4jam4lgxU2jvE8tHdtFk0Q"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=Geist:wght@500;600;700;800&family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-surface antialiased">
        <AuthProvider>
          {/* MyGuestPlayers header, footer and icons for the directory pages (the former Soccer Near Me
              sections). app/mgp pages bring their own MgpPage frame, so it renders nothing there. */}
          <SiteChrome>
            <main className="min-h-screen">{children}</main>
          </SiteChrome>
        </AuthProvider>
      </body>
    </html>
  );
}
