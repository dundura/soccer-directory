// Menu hub pages (Neil 2026-12-25, "top 3 and more"): one simple page per menu group, a heading, one line,
// then a big tappable card for every link in the group. Menu data: src/lib/mgp-nav.ts.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MgpPage } from "./mgp-ui";
import { MgpHubLinks } from "./mgp-hub-links";
import { mgpMetadata } from "@/lib/mgp-metadata";
import { navGroupForHub } from "@/lib/mgp-nav";

export function mgpHubMetadata(href: string): Metadata {
  const g = navGroupForHub(href);
  if (!g?.hub) return {};
  return mgpMetadata({ host: "mgp", path: href, title: g.hub.seoTitle, description: g.hub.description, image: "home" });
}

export function MgpHubPage({ href }: { href: string }) {
  const g = navGroupForHub(href);
  if (!g?.hub) notFound();
  return (
    <MgpPage>
      <div className="py-4 sm:py-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0f3154] mb-2">{g.hub.title}</h1>
        <p className="text-[17px] text-[#52667b] mb-6">{g.hub.intro}</p>
        <MgpHubLinks
          links={g.links.map((l) => ({ href: l.href, label: l.label, blurb: l.blurb, icon: l.icon }))}
          placeholder={`Search ${g.hub.title.replace(/\.$/, "").toLowerCase()}`}
          searchInside={href === "/resources"}
        />
      </div>
    </MgpPage>
  );
}
