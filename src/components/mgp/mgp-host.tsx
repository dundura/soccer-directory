"use client";

import { createContext, useContext, type AnchorHTMLAttributes, type ReactNode } from "react";

// True inside app/mgp/* (the pages served on myguestplayers.com). The same page
// components also render on soccer-near-me.com/guest-play, where this is false.
const MgpHostContext = createContext(false);

export function MgpHostProvider({ children }: { children: ReactNode }) {
  return <MgpHostContext.Provider value={true}>{children}</MgpHostContext.Provider>;
}

export function useIsMgpHost(): boolean {
  return useContext(MgpHostContext);
}

/** The board's links on myguestplayers.com: /guest-play is / there (301), and the ?view= lists live
 *  on /browse. soccer-near-me.com keeps /guest-play (Neil, 2026-12-17). */
export function mgpBoardHref(href: string, onMgp: boolean): string {
  if (!onMgp || !/^\/guest-play(?=$|[?#])/.test(href)) return href;
  const view = /[?&]view=(teams|players)/.exec(href)?.[1];
  if (view) return `/browse?tab=${view}`;
  const hash = href.includes("#") ? href.slice(href.indexOf("#")) : "";
  return `/${hash}`;
}

/** <a> to the board that points at the right URL for the host it renders on. */
export function MgpBoardLink({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={mgpBoardHref(href, useIsMgpHost())} {...rest} />;
}
