"use client";

// Amazon gear strip shown just above the footer on every Soccer Near Me page
// (site-chrome Footer) and every MyGuestPlayers page (MgpPage frame). Neil
// 2026-12-20: "product affiliates on every page in guest player and soccer near me".
// Products come from the shared 100-pick list (src/data/amazon-picks.json) and are
// matched to the page's path, so a futsal page shows futsal gear and a guest-play
// listing shows game-day gear. Same path, same picks: no reshuffle on reload.
// Neil 2026-12-20 "products higher": listing pages render it inline right under
// the listing details (placement="inline"); the footer copy then stays away from
// those pages, and from account / form pages altogether.
import { usePathname } from "next/navigation";
import { pickFor, pickHref, pickIcon, isAmazon } from "@/lib/amazon-picks";

// Extra words per section so short paths still match the right kind of gear.
const SECTION_WORDS: [RegExp, string][] = [
  [/guest-play|players|quick-posts|tryouts|browse/, "game tournament bag cleat shin water travel"],
  [/futsal/, "futsal indoor"],
  [/camps|special-events|international-trips/, "summer heat water bag travel"],
  [/college-recruiting|showcase/, "highlight recruit college video"],
  [/books-and-authors|ebooks|blogs?|posts/, "book parent mindset"],
  [/trainers|services|consultants|focus|free/, "drill cone practice ball mastery rebound"],
  [/clubs|teams|club-reviews|rankings/, "season cleat shin game sideline parent"],
  [/scrimmages|event|fundraiser|giveaways/, "game tournament sideline team"],
  [/podcasts|forum|facebook-groups|instagram-pages/, "parent book practice"],
  [/gear|shop/, "ball cone goal rebound"],
];

// Listing pages that carry the inline copy (see INLINE insertions in app/*/[slug]). Blog posts
// (/blog/<slug>) show matched picks inside the article template instead, with no footer gear
// grid (Blog Redesign standards, Neil 2026-12-21).
const INLINE_ROUTES = /^\/(blog|camps|blogs|books-and-authors|college-recruiting|consultants|ebooks|facebook-groups|futsal|gear|giveaways|international-trips|photo-video-services|podcasts|scrimmages|services|shop|special-events|tournaments|trainers|training-apps|tryouts|youtube-channels|clubs|teams|players|guest-play\/posts|guest-play)\/(?!posts$)[^/]+$/;
// Account and form pages, and the pro/rel ebook sign-up page (Neil 2026-12-25), get no products at all.
const NO_PICKS = /^\/promotion-and-relegation$|^\/(dashboard|admin|reset-password|get-listed)(\/|$)|\/(new|edit)$|^\/guest-play\/(team|admin)(\/|$)/;

export function AmazonPicksStrip({ site, placement = "footer" }: { site: "snm" | "mgp"; placement?: "footer" | "inline" }) {
  // myguestplayers.com pages are rewrites into app/mgp: the server render sees
  // "/mgp/..." while the browser sees "/...". Drop the prefix so both pick the
  // same products (otherwise React hydration mismatch on the MGP home page).
  const path = (usePathname() || "/").replace(/^\/mgp(?=\/|$)/, "") || "/";
  if (NO_PICKS.test(path)) return null;
  if (placement === "footer" && INLINE_ROUTES.test(path)) return null;
  const words = path.replace(/[\/\-_]+/g, " ");
  const extra = SECTION_WORDS.filter(([re]) => re.test(path)).map(([, w]) => w).join(" ");
  const siteWords = site === "mgp" ? "game tournament bag travel water" : "";
  const picks = pickFor(`${words} ${extra} ${siteWords}`, 4, `${site}${path}`);

  const heading =
    placement === "inline" ? (site === "mgp" ? "Pack for game day" : "Recommended gear") : site === "mgp" ? "Game-day gear for guest players" : "Gear for the season";
  const sub =
    site === "mgp"
      ? "What we pack for guest games and tournaments."
      : "Picks from Anytime Soccer Training coaches and parents.";

  return (
    <section
      aria-label="Recommended soccer gear"
      className={placement === "inline" ? "my-8 rounded-2xl border border-[#dce4eb] bg-white" : "bg-white border-t border-[#dce4eb]"}
    >
      <div className={placement === "inline" ? "p-4 sm:p-6" : "max-w-[1160px] mx-auto px-5 py-10"}>
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0f3154] m-0">{heading}</h2>
            <p className="text-sm text-[#52667b] mt-1 mb-0">{sub}</p>
          </div>
          <a
            href="https://www.anytime-soccer.com/our-picks"
            target="_blank"
            rel="noopener"
            className="text-sm font-bold text-[#0f3154] underline"
          >
            See all 100 picks
          </a>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {picks.map((p) => (
            <a
              key={p.name}
              href={pickHref(p)}
              target="_blank"
              rel={isAmazon(p) ? "nofollow sponsored noopener noreferrer" : "noopener"}
              className="group flex flex-col bg-white border border-[#dce4eb] rounded-xl overflow-hidden hover:border-[#90a5bb] hover:-translate-y-0.5 transition-all no-underline"
            >
              <div className={`relative ${placement === "inline" ? "aspect-[4/3]" : "aspect-square"} bg-[#f6f9fc] flex items-center justify-center`}>
                {p.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.image} alt={p.name} loading="lazy" className="w-full h-full object-contain p-4 bg-white" />
                ) : (
                  <span className={placement === "inline" ? "text-4xl sm:text-5xl" : "text-5xl sm:text-6xl"} aria-hidden="true">{pickIcon(p)}</span>
                )}
                <span className="absolute top-2 left-2 bg-[#0f3154] text-white text-[11px] font-semibold px-2 py-0.5 rounded-full">
                  {p.best}
                </span>
              </div>
              <div className="p-3 flex flex-col flex-1">
                <p className="text-sm font-bold text-[#0f3154] leading-snug m-0 group-hover:text-[#dc373e]">{p.name}</p>
                <p className="text-xs text-[#52667b] leading-snug mt-1 mb-2">{p.why}</p>
                <span className="mt-auto text-xs font-bold text-[#dc373e]">
                  {isAmazon(p) ? "View on Amazon →" : "See the book →"}
                </span>
              </div>
            </a>
          ))}
        </div>

        <p className="text-xs text-[#52667b] mt-4 mb-0">
          As an Amazon Associate we earn from qualifying purchases, at no extra cost to you.
        </p>
      </div>
    </section>
  );
}
