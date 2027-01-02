"use client";
// MyGuestPlayers header from the redesign (Neil 2026-12-19): logo, the grouped site menu (2026-12-25 merge),
// Sign in or My account, and Post a listing. Phones and narrow screens get one menu button.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { MgpIcon } from "./mgp-icon";
import { MgpBoardLink, useIsMgpHost } from "./mgp-host";
import { NAV_GROUPS, NAV_TOP, type NavGroup } from "@/lib/mgp-nav";

export const MGP_BRAND_SRC = "/myguestplayers-assets/v2/brand-520.png";

// Soccer Near Me merged into MyGuestPlayers (Neil approved 2026-12-25): one menu for the whole site, grouped
// Guest Play / Teams / Resources (Tournaments & Camps in Guest Play; College and Rankings in Resources, Neil 2026-12-29). The groups live in
// src/lib/mgp-nav.ts: each shows its top 3 links, then "More" to its hub page (Neil 2026-12-25).

export function MgpBrand() {
  return (
    <MgpBoardLink href="/guest-play" className="mg-brand" aria-label="MyGuestPlayers home">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={MGP_BRAND_SRC} width={520} height={104} alt="MyGuestPlayers" />
    </MgpBoardLink>
  );
}

export function MgpHeader() {
  const pathname = usePathname() || "";
  const { data: session, status } = useSession();
  const onMgp = useIsMgpHost();
  const [tab, setTab] = useState("");
  const [menu, setMenu] = useState("");
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => { setTab(new URLSearchParams(window.location.search).get("tab") || ""); }, [pathname]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!navRef.current?.contains(e.target as Node)) setMenu(""); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setMenu(""); };
    document.addEventListener("click", close);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", key); };
  }, [menu]);

  const path = pathname.replace(/^\/mgp(?=\/|$)/, "") || "/";
  const signedIn = status === "authenticated";
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const isCurrent = (href: string) => {
    const [p, q] = href.split("?");
    if (p.startsWith("#")) return false;
    if (q) return path === p && (q === `tab=${tab}` || (!tab && q === "tab=teams"));
    return path === p || (p !== "/" && path.startsWith(`${p}/`));
  };
  const cur = (on: boolean) => (on ? { "aria-current": "page" as const } : {});
  // A group with a hub shows its top links, then "More" (the hub lists them all).
  const shown = (g: NavGroup) => (g.hub ? g.links.slice(0, NAV_TOP) : g.links);
  const groupCurrent = (g: NavGroup) => g.links.some((l) => isCurrent(l.href)) || (!!g.hub && isCurrent(g.hub.href));
  const links = (g: NavGroup) => (
    <>
      {shown(g).map((l) => (
        <a key={l.href} href={l.href} onClick={() => setMenu("")} {...cur(isCurrent(l.href))}>{l.label}</a>
      ))}
      {g.hub && (
        <a className="mg-more-link" href={g.hub.href} onClick={() => setMenu("")} {...cur(path === g.hub.href)}>
          More <MgpIcon name="chevron-right" size={15} />
        </a>
      )}
    </>
  );
  const account = onMgp ? <a href="/dashboard" {...cur(path === "/dashboard")}>{signedIn ? "My account" : "Sign in"}</a> : null;

  return (
    <header className="mg-nav" ref={navRef}>
      <div className="mg-wrap mg-navbar">
        <MgpBrand />
        <nav className="mg-navlist" aria-label="Find soccer">
          {NAV_GROUPS.filter((g) => !g.hidden).map((g) => (
            <div className="mg-group" key={g.key}>
              {g.hub ? (
                <>
                  <a className="mg-trigger" href={g.hub.href} {...(groupCurrent(g) ? { "data-current": "" } : {})}>{g.label}</a>
                  <button type="button" className="mg-trigger mg-caret" aria-label={`${g.label} menu`} aria-expanded={menu === g.key} aria-controls={`mg-menu-${g.key}`}
                    onClick={(e) => { e.stopPropagation(); setMenu(menu === g.key ? "" : g.key); }}>
                    <MgpIcon name="chevron-down" size={15} />
                  </button>
                </>
              ) : (
                <button type="button" className="mg-trigger" aria-expanded={menu === g.key} aria-controls={`mg-menu-${g.key}`}
                  {...(groupCurrent(g) ? { "data-current": "" } : {})}
                  onClick={(e) => { e.stopPropagation(); setMenu(menu === g.key ? "" : g.key); }}>
                  {g.label} <MgpIcon name="chevron-down" size={15} />
                </button>
              )}
              <div className="mg-dropdown" id={`mg-menu-${g.key}`} hidden={menu !== g.key}>{links(g)}</div>
            </div>
          ))}
        </nav>
        <div className="mg-navend">
          <div className="mg-access">
            {isAdmin && <a href="/guest-play/admin/quick-add">Quick add</a>}
            {account}
          </div>
          {/* Site-wide search, on every page (Neil 2027-01-02). */}
          <a className="mg-searchlink" href="/search" aria-label="Search the site" {...cur(path === "/search")}><MgpIcon name="search" size={22} /></a>
          <a className="mg-btn mg-primary mg-newpost" href="/guest-play/posts/new"><MgpIcon name="plus" size={18} /><span>Post<span className="mg-long"> a listing</span></span></a>
          <button type="button" className="mg-mob" aria-label={menu === "mob" ? "Close menu" : "Menu"} aria-controls="mg-mobile" aria-expanded={menu === "mob"}
            onClick={(e) => { e.stopPropagation(); setMenu(menu === "mob" ? "" : "mob"); }}>
            <MgpIcon name={menu === "mob" ? "x" : "menu"} size={26} />
          </button>
        </div>
      </div>
      <nav className="mg-drawer" id="mg-mobile" aria-label="Mobile menu" hidden={menu !== "mob"}>
        <div className="mg-wrap">
          {NAV_GROUPS.filter((g) => !g.hidden).map((g) => (
            <details key={g.key} className="mg-dgroup" open={groupCurrent(g) || undefined}>
              <summary>{g.label} <MgpIcon name="chevron-down" size={15} /></summary>
              <div>{links(g)}</div>
            </details>
          ))}
          <div className="mg-dextra">
            {account}
            {isAdmin && <a href="/guest-play/admin/quick-add">Quick add</a>}
            <a href="#contact" onClick={() => setMenu("")}>Contact us</a>
          </div>
        </div>
      </nav>
    </header>
  );
}
