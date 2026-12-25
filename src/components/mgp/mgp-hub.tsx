// Menu hub pages (Neil 2026-12-25, "top 3 and more"): one simple page per menu group, a heading, one line,
// then a big tappable card for every link in the group. Menu data: src/lib/mgp-nav.ts.
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MgpPage } from "./mgp-ui";
import { MgpIcon } from "./mgp-icon";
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
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {g.links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="group flex items-center gap-4 h-full min-h-[96px] p-5 rounded-[14px] bg-white border border-[#dce4eb] shadow-[0_3px_9px_#19375208] text-[#0f3154] no-underline hover:border-[#90a5bb]">
                <span className="flex-none grid place-items-center w-12 h-12 rounded-full bg-[#fdecec] text-[#dc373e]">
                  <MgpIcon name={l.icon} size={24} />
                </span>
                <span className="flex-1 min-w-0">
                  <b className="block text-[19px] leading-tight group-hover:text-[#c32933]">{l.label}</b>
                  <small className="block text-[15px] text-[#52667b] mt-1">{l.blurb}</small>
                </span>
                <MgpIcon name="chevron-right" size={20} className="flex-none text-[#90a5bb]" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </MgpPage>
  );
}
