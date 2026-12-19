"use client";

// Redesigned Soccer Near Me header: brand, 4-item menu, Saved, sign-in (existing next-auth
// session: Dashboard / Log out) and the red Get listed button. Below 1060px the menu folds
// into a panel; below 740px each menu's links sit in two columns.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { MAIN_NAV, activeMenu } from "./nav";
import { Icon } from "./icon";
import { SavedDot } from "./saved";

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const { data: session } = useSession();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const active = activeMenu(pathname);

  // Close everything on navigation.
  useEffect(() => { setOpenMenu(null); setMobileOpen(false); setAccountOpen(false); }, [pathname]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) { setOpenMenu(null); setMobileOpen(false); setAccountOpen(false); }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setOpenMenu(null); setMobileOpen(false); setAccountOpen(false); }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  return (
    <header className="sn-header" ref={ref}>
      <div className="sn-wrap sn-bar">
        <a className="sn-brand" href="/">
          <img src="/logo.png" width={35} height={35} alt="" className="rounded-full" />
          Soccer Near Me
        </a>
        <nav id="sn-navigation" className={`sn-nav ${mobileOpen ? "sn-open" : ""}`} aria-label="Main navigation">
          {MAIN_NAV.map((menu) => (
            <div key={menu.key} className={`sn-navitem ${active === menu.key ? "sn-active" : ""}`}>
              {menu.href ? (
                <a href={menu.href} aria-current={active === menu.key ? "page" : undefined}>{menu.label}</a>
              ) : (
                <>
                  <button
                    type="button"
                    aria-expanded={openMenu === menu.key}
                    aria-controls={`sn-menu-${menu.key}`}
                    onClick={() => setOpenMenu(openMenu === menu.key ? null : menu.key)}
                  >
                    {menu.label} <Icon name="chevron-down" size={15} />
                  </button>
                  <div className={`sn-popmenu ${menu.key === "resources" || menu.key === "community" ? "sn-right" : ""}`} id={`sn-menu-${menu.key}`} hidden={openMenu !== menu.key}>
                    <div className="sn-menugrid">
                      {menu.sections!.map((s) => (
                        <section key={s.title}>
                          <h3>{s.title}</h3>
                          {s.links.map((l) => (
                            <a key={l.href} href={l.href}><Icon name={l.icon} size={18} />{l.label}</a>
                          ))}
                        </section>
                      ))}
                    </div>
                    {menu.more && (
                      <a className="sn-arrow" href={menu.more.href}>{menu.more.label} <Icon name="arrow-right" size={17} /></a>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
          {session ? (
            <>
              <a className="sn-mobile-only sn-mobile-link" href="/dashboard">Dashboard</a>
              <button type="button" className="sn-mobile-only sn-mobile-link" onClick={() => signOut({ callbackUrl: "/" })}>Log out</button>
            </>
          ) : (
            <a className="sn-mobile-only sn-mobile-link" href="/dashboard">Sign in</a>
          )}
        </nav>
        <div className="sn-tools">
          <a href="/saved" className="sn-saved" aria-label="Saved listings">
            <Icon name="bookmark" size={20} /><span>Saved</span><SavedDot />
          </a>
          <div className="sn-signin sn-desk">
            {session ? (
              <>
                <button type="button" aria-expanded={accountOpen} onClick={() => setAccountOpen(!accountOpen)}>
                  Account <Icon name="chevron-down" size={15} />
                </button>
                {accountOpen && (
                  <div className="sn-signin-menu">
                    <a href="/dashboard">Dashboard</a>
                    <button type="button" onClick={() => { setAccountOpen(false); signOut({ callbackUrl: "/" }); }}>Log out</button>
                  </div>
                )}
              </>
            ) : (
              <a href="/dashboard">Sign in</a>
            )}
          </div>
          <a href="/get-listed" className="sn-btn">Get listed</a>
          <button
            type="button"
            className="sn-mobile-only sn-hamb"
            aria-expanded={mobileOpen}
            aria-controls="sn-navigation"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => { setMobileOpen(!mobileOpen); setOpenMenu(null); }}
          >
            <Icon name={mobileOpen ? "x" : "menu"} size={25} />
          </button>
        </div>
      </div>
    </header>
  );
}
