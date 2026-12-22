"use client";
// MyGuestPlayers header from the redesign (Neil 2026-12-19): logo, Find a team / Find players (2026-12-22),
// a Resources menu, Sign in or My account, and Post a listing. Phones get one menu button.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { MgpIcon } from "./mgp-icon";
import { MgpBoardLink, useIsMgpHost } from "./mgp-host";

export const MGP_BRAND_SRC = "/myguestplayers-assets/v2/brand-520.png";

const RESOURCES: [string, string, string][] = [
  ["/blog", "Blog", "book-open"],
  ["/quick-posts/new", "Make a quick post", "zap"],
  ["#alerts", "Listing alerts", "bell"],
  ["#alerts-players", "Coaches: player alerts", "bell"],
  ["/tournaments/new", "Add a tournament", "trophy"],
  ["#contact", "Contact us", "mail"],
];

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
  const [menu, setMenu] = useState<"" | "res" | "mob">("");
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
  const onBrowse = path === "/browse";
  const onFindTeam = /^\/(find-a-team|tryouts|tournaments|futsal)(\/|$)/.test(path) && path !== "/tournaments/new";
  const cur = (on: boolean) => (on ? { "aria-current": "page" as const } : {});
  const signedIn = status === "authenticated";
  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const pages = (
    <>
      {/* Two items (Neil 2026-12-22): Find a team has tabs for guest play, tryouts, tournaments and futsal. */}
      <a href="/find-a-team" {...cur(onFindTeam || (onBrowse && tab !== "players"))}>Find a team</a>
      <a href="/browse?tab=players" {...cur(onBrowse && tab === "players")}>Find players</a>
    </>
  );
  const resources = RESOURCES.map(([href, label, icon]) => (
    <a key={href} href={href} onClick={() => setMenu("")} {...cur(path === href)}><MgpIcon name={icon} size={18} />{label}</a>
  ));
  const account = onMgp ? <a href="/dashboard" {...cur(path === "/dashboard")}>{signedIn ? "My account" : "Sign in"}</a> : null;

  return (
    <header className="mg-nav" ref={navRef}>
      <div className="mg-wrap mg-navbar">
        <MgpBrand />
        <nav className="mg-navlist" aria-label="Find soccer">
          {pages}
          <div className="mg-group">
            <button type="button" className="mg-trigger" aria-expanded={menu === "res"} aria-controls="mg-resources"
              onClick={(e) => { e.stopPropagation(); setMenu(menu === "res" ? "" : "res"); }}>
              Resources <MgpIcon name="chevron-down" size={15} />
            </button>
            <div className="mg-dropdown" id="mg-resources" hidden={menu !== "res"}>{resources}</div>
          </div>
        </nav>
        <div className="mg-navend">
          <div className="mg-access">
            {isAdmin && <a href="/guest-play/admin/quick-add">Quick add</a>}
            {account}
          </div>
          <a className="mg-btn mg-primary mg-newpost" href="/guest-play/posts/new"><MgpIcon name="plus" size={18} /><span>Post<span className="mg-long"> a listing</span></span></a>
          <button type="button" className="mg-mob" aria-label={menu === "mob" ? "Close menu" : "Menu"} aria-controls="mg-mobile" aria-expanded={menu === "mob"}
            onClick={(e) => { e.stopPropagation(); setMenu(menu === "mob" ? "" : "mob"); }}>
            <MgpIcon name={menu === "mob" ? "x" : "menu"} size={26} />
          </button>
        </div>
      </div>
      <nav className="mg-drawer" id="mg-mobile" aria-label="Mobile menu" hidden={menu !== "mob"}>
        <div className="mg-wrap">
          {pages}
          {resources}
          {account}
          {isAdmin && <a href="/guest-play/admin/quick-add">Quick add</a>}
        </div>
      </nav>
    </header>
  );
}
