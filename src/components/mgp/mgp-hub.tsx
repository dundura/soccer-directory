// Menu hub pages (Neil 2026-12-25, "top 3 and more"): one page per menu group. Restyled like the
// anytime-soccer.com Free Resource Hub (Neil 2026-12-25): navy hero that fades into a photo, a search
// pill, the group's top 3 links as big photo tiles, then every other link as a photo card.
// Menu data: src/lib/mgp-nav.ts. Photos: src/lib/mgp-hub-art.ts.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MgpPage } from "./mgp-ui";
import { MgpHubLinks } from "./mgp-hub-links";
import { mgpMetadata } from "@/lib/mgp-metadata";
import { navGroupForHub } from "@/lib/mgp-nav";
import { HUB_HERO, HUB_HERO_SOCIAL, LINK_ART } from "@/lib/mgp-hub-art";
import "./mgp-hub.css";

const SITE = "https://myguestplayers.com";

export function mgpHubMetadata(href: string): Metadata {
  const g = navGroupForHub(href);
  if (!g?.hub) return {};
  // Link preview: the hub's own hero photo, the site image when it has none.
  const hero = HUB_HERO[href];
  return mgpMetadata({ host: "mgp", path: href, title: g.hub.seoTitle, description: g.hub.description, image: "home", heroImage: HUB_HERO_SOCIAL[href] ? { url: HUB_HERO_SOCIAL[href], width: 1200, height: 630 } : hero ? { url: hero, width: 1600, height: 900 } : undefined });
}

/** "Tournaments and camps." -> ["Tournaments and", "camps."] so the last word can be red. */
function splitTitle(t: string): [string, string] {
  const i = t.trim().lastIndexOf(" ");
  return i < 0 ? ["", t] : [t.slice(0, i), t.slice(i + 1)];
}

export function MgpHubPage({ href }: { href: string }) {
  const g = navGroupForHub(href);
  if (!g?.hub) notFound();
  const [lead, last] = splitTitle(g.hub.title);
  const hero = HUB_HERO[href];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: g.hub.seoTitle,
    description: g.hub.description,
    url: `${SITE}${href}`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: g.links.map((l, i) => ({ "@type": "ListItem", position: i + 1, name: l.label, url: `${SITE}${l.href}` })),
    },
  };
  return (
    <MgpPage bare>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mh">
        <header className="mh-hero">
          {hero && <img className="mh-banner" src={hero} alt="" width={1600} height={900} fetchPriority="high" />}
          <div className="mh-wrap mh-herotext">
            <h1>{lead && <>{lead} </>}<em>{last}</em></h1>
            <p>{g.hub.intro}</p>
          </div>
        </header>
        <MgpHubLinks
          links={g.links.map((l) => ({ href: l.href, label: l.label, blurb: l.blurb, icon: l.icon, image: LINK_ART[l.href] }))}
          placeholder={`Search ${g.hub.title.replace(/\.$/, "").toLowerCase()}`}
          searchInside={href === "/resources"}
        />
      </div>
    </MgpPage>
  );
}
