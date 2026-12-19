import type { Metadata } from "next";
import AuthProvider from "@/components/session-provider";
import { SiteChrome } from "@/components/site-chrome";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.soccer-near-me.com"),
  title: "Soccer Near Me | Find Youth Soccer Teams, Clubs, Camps & Trainers",
  description: "The #1 directory for youth soccer. Find clubs, teams, private trainers, camps, and guest player opportunities near you. Powered by Anytime Soccer Training.",
  keywords: "youth soccer, soccer teams, soccer clubs, soccer camps, private soccer trainer, guest player, ECNL, MLS Next",
  openGraph: {
    title: "Soccer Near Me | Find Youth Soccer Teams, Clubs, Camps & Trainers Near You",
    description: "The #1 directory for youth soccer. Find clubs, teams, private trainers, camps, and guest player opportunities near you.",
    siteName: "Soccer Near Me",
    images: [{ url: "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/uploads/1774543421478-69mfuk.png", width: 1200, height: 630, type: "image/png" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Soccer Near Me | Find Youth Soccer Teams, Clubs, Camps & Trainers Near You",
    description: "The #1 directory for youth soccer. Find clubs, teams, private trainers, camps, and guest player opportunities near you.",
    images: ["https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/uploads/1774543421478-69mfuk.png"],
  },
  verification: {
    google: "x81LGGZFw2fYxi9m7wUWT4jam4lgxU2jvE8tHdtFk0Q",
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
          {/* Soccer Near Me header, banner, footer and PWA head tags. Not rendered at all
              under the MyGuestPlayers segment (app/mgp, served on myguestplayers.com). */}
          <SiteChrome>
            <main className="min-h-screen">{children}</main>
          </SiteChrome>
        </AuthProvider>
      </body>
    </html>
  );
}
