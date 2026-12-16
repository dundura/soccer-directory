"use client";

import { createContext, useContext, type ReactNode } from "react";

// True inside app/mgp/* (the pages served on myguestplayers.com). The same page
// components also render on soccer-near-me.com/guest-play, where this is false.
const MgpHostContext = createContext(false);

export function MgpHostProvider({ children }: { children: ReactNode }) {
  return <MgpHostContext.Provider value={true}>{children}</MgpHostContext.Provider>;
}

export function useIsMgpHost(): boolean {
  return useContext(MgpHostContext);
}
