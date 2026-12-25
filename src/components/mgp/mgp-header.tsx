"use client";
// MyGuestPlayers header from the redesign (Neil 2026-12-19): logo, the grouped site menu (2026-12-25 merge),
// Sign in or My account, and Post a listing. Phones and narrow screens get one menu button.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { MgpIcon } from "./mgp-icon";
import { MgpBoardLink, useIsMgpHost } from "./mgp-host";

export const MGP_BRAND_SRC = "/myguestplayers-assets/v2/brand-520.png";

// Soccer Near Me merged into MyGuestPlayers (Neil approved 2026-12-25): one menu for the whole site, grouped
// Guest Play / Clubs & Teams / Tournaments & Camps / College / Rankings / Training.
type NavLink = [href: string, label: string];
export const NAV_GROUPS: { key: string; label: string; wide?: boolean; links: NavLink[] }[] = [
  { key: "guest", label: "Guest Play", links: [
    ["/browse?tab=teams", "Find opportunities"],
    ["/browse?tab=players", "Find guest players"],
    ["/quick-posts", "Quick posts"],
    ["/quick-posts/new", "Make a quick post"],
    ["/scrimmages", "Scrimmages"],
    ["#alerts", "Listing alerts"],
    ["/blog", "Guest play blog"],
  ] },
  { key: "clubs", label: "Clubs & Teams", links: [
    ["/clubs", "Club search"],
    ["/teams", "Teams"],
    ["/tryouts", "Tryouts"],
    ["/club-reviews", "Club reviews"],
    ["/futsal", "Futsal"],
    ["/npl", "National 1 League (N1)"],
    ["/get-listed", "List your club or team"],
  ] },
  { key: "events", label: "Tournaments & Camps", links: [
    ["/tournaments", "Tournaments near you"],
    ["/youth-tournaments", "Top youth tournaments"],
    ["/camps", "Camps near you"],
    ["/youth-soccer-camps", "Top youth soccer camps"],
    ["/special-events", "Special events"],
    ["/international-trips", "International trips"],
    ["/fundraiser", "Fundraisers"],
  ] },
  { key: "college", label: "College", links: [
    ["/college-recruiting", "College recruiting"],
    ["/consultants", "Recruiting consultants"],
    ["/college-coach-email", "Email a college coach"],
    ["/hbcu-soccer", "HBCU soccer"],
    ["/canada-college-soccer", "College soccer in Canada"],
    ["/college-club-soccer", "College club soccer"],
  ] },
  { key: "rankings", label: "Rankings", links: [
    ["/rankings", "Youth soccer rankings"],
    ["/rankings/national", "National team rankings"],
    ["/rankings/events", "Event rankings"],
    ["/ecnl/girls", "ECNL girls clubs"],
    ["/ecnl/boys", "ECNL boys clubs"],
    ["/girls-academy", "Girls Academy clubs"],
    ["/mls-next", "Independent MLS NEXT"],
  ] },
  { key: "training", label: "Training", wide: true, links: [
    ["/trainers", "Private trainers"],
    ["/training-apps", "Training apps"],
    ["/free", "Free resources"],
    ["/ebooks", "Ebooks"],
    ["/articles", "Articles"],
    ["/gear", "Gear picks"],
    ["/podcasts", "Podcasts"],
    ["/youtube-channels", "YouTube channels"],
    ["/instagram-pages", "Instagram pages"],
    ["/tiktok-pages", "TikTok pages"],
    ["/facebook-groups", "Facebook groups"],
    ["/blogs", "Soccer blogs"],
    ["/books-and-authors", "Books & authors"],
    ["/photo-video-services", "Photo & video"],
    ["/services", "Services"],
  ] },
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
  const links = (g: (typeof NAV_GROUPS)[number]) => g.links.map(([href, label]) => (
    <a key={href} href={href} onClick={() => setMenu("")} {...cur(isCurrent(href))}>{label}</a>
  ));
  const account = onMgp ? <a href="/dashboard" {...cur(path === "/dashboard")}>{signedIn ? "My account" : "Sign in"}</a> : null;

  return (
    <header className="mg-nav" ref={navRef}>
      <div className="mg-wrap mg-navbar">
        <MgpBrand />
        <nav className="mg-navlist" aria-label="Find soccer">
          {NAV_GROUPS.map((g) => (
            <div className="mg-group" key={g.key}>
              <button type="button" className="mg-trigger" aria-expanded={menu === g.key} aria-controls={`mg-menu-${g.key}`}
                {...(g.links.some(([h]) => isCurrent(h)) ? { "data-current": "" } : {})}
                onClick={(e) => { e.stopPropagation(); setMenu(menu === g.key ? "" : g.key); }}>
                {g.label} <MgpIcon name="chevron-down" size={15} />
              </button>
              <div className={`mg-dropdown${g.wide ? " mg-dropdown-wide" : ""}`} id={`mg-menu-${g.key}`} hidden={menu !== g.key}>{links(g)}</div>
            </div>
          ))}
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
          {NAV_GROUPS.map((g) => (
            <details key={g.key} className="mg-dgroup" open={g.links.some(([h]) => isCurrent(h)) || undefined}>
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
