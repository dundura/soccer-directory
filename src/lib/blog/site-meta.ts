// Per-site pieces of the shared blog template: the in-body site action, gear detection, dates.
import type { SiteAction } from "@/components/blog/blog-article";

/** Stored dates come as "Feb 20, 2026", "February 27, 2026" or ISO; returns YYYY-MM-DD or null. */
export function isoDate(s: string | null | undefined): string | null {
  if (!s) return null;
  const iso = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  const d = new Date(`${s} 12:00 UTC`);
  if (isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

const GEAR_SLUG = /(gear|equipment|soccer-balls|rebounder|grip-socks|cleats|shin-guard|mini-soccer-field|soccer-goal)/;
export function isGearPost(slug: string, category?: string): boolean {
  return /gear|equipment/i.test(category || "") || GEAR_SLUG.test(slug);
}

// Soccer Near Me: send readers to the directory or event filter that fits the article.
const SNM_ACTIONS: [RegExp, SiteAction][] = [
  [/guest[- ]play|guest player|player card/, { title: "Find guest player opportunities", label: "Browse guest spots", href: "https://myguestplayers.com/browse" }],
  [/college|recruit|showcase|id camp|hbcu|juco|ncaa|naia/, { title: "College recruiting help near you", label: "Browse recruiting services", href: "/college-recruiting" }],
  [/camp/, { title: "Find soccer camps near you", label: "Browse camps", href: "/camps" }],
  [/tryout/, { title: "Find tryouts near you", label: "Browse tryouts", href: "/tryouts" }],
  [/tournament/, { title: "Find tournaments near you", label: "Browse tournaments", href: "/tournaments" }],
  [/futsal/, { title: "Find futsal near you", label: "Browse futsal", href: "/futsal" }],
  [/\bapps?\b/, { title: "Compare soccer training apps", label: "Browse training apps", href: "/training-apps" }],
  [/gear|equipment|ball|rebounder|socks|cleat/, { title: "Shop soccer gear picks", label: "Browse gear", href: "/gear" }],
  [/coach|licen[cs]e/, { title: "Find soccer clubs and teams near you", label: "Browse clubs", href: "/clubs" }],
  [/home training|at home|drill|routine|ball mastery|skill|train/, { title: "Find a private soccer trainer near you", label: "Browse trainers", href: "/trainers" }],
];
const SNM_DEFAULT: SiteAction = { title: "Find youth soccer clubs near you", label: "Browse clubs", href: "/clubs" };

export function snmAction(title: string, category: string): SiteAction {
  const hay = `${title} ${category}`.toLowerCase();
  return SNM_ACTIONS.find(([re]) => re.test(hay))?.[1] ?? SNM_DEFAULT;
}

// MyGuestPlayers: players browse opportunities, coaches list an opening.
export function mgpAudience(title: string, category: string): "coaches" | "parents" {
  return /coach/i.test(`${category} ${title}`) ? "coaches" : "parents";
}
export function mgpAction(audience: "coaches" | "parents"): SiteAction {
  return audience === "coaches"
    ? { title: "Short a player? List your opening", label: "Post a listing", href: "/guest-play/posts/new?kind=team" }
    : { title: "Find guest player opportunities", label: "Browse opportunities", href: "/browse?tab=teams" };
}
