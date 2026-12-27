import { pageMeta } from "@/lib/og";
import { Anton, Inter } from "next/font/google";
import "./hub.css";
import HubV2 from "./HubV2";
import { hubJsonLd } from "./hubData";

// Same design as anytime-soccer.com/free-resource-hub (Neil 2026-12-26): hero, search, type filter,
// Grid / List / Table, saved bookmarks, top picks (7-Day plan first) and FAQ. Content: ./hubData.ts.
const anton = Anton({ weight: "400", subsets: ["latin"], variable: "--hub-anton", display: "swap" });
const inter = Inter({ weight: ["400", "700"], subsets: ["latin"], variable: "--hub-inter", display: "swap" });

const DESC = "Free soccer training plans, ebooks, age group calculator, and community groups. Everything you need to develop your player — completely free.";

export const metadata = pageMeta("/free", "Free Resources | MyGuestPlayers", DESC);

export default function FreePage() {
  return (
    <div className={`${anton.variable} ${inter.variable}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: hubJsonLd("https://myguestplayers.com/free", DESC) }} />
      <HubV2 />
    </div>
  );
}
