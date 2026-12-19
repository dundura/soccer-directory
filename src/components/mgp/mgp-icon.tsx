// Lucide icons for the MyGuestPlayers redesign (Neil 2026-12-19). Server and client safe.
import { MGP_ICON_PATHS } from "./mgp-icon-paths";

export function MgpIcon({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`ico ico-${name} ${className}`}
      dangerouslySetInnerHTML={{ __html: MGP_ICON_PATHS[name] || MGP_ICON_PATHS["circle-help"] }} />
  );
}
