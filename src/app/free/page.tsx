import { pageMeta } from "@/lib/og";
import type { Metadata } from "next";
import { ResourceSearch, type ResourceItem } from "@/components/resource-search";
import { resourceText } from "@/lib/resource-search-utils";
import { trainingPlans, ebooks, communities, CALCULATOR } from "@/lib/free-resources";

export const metadata = pageMeta("/free", "Free Resources | MyGuestPlayers", "Free soccer training plans, ebooks, age group calculator, and community groups. Everything you need to develop your player — completely free.");

// Search + "Type" filter over every free resource on the page (Neil 2026-12-25). With nothing typed or picked,
// the page shows its normal sections below.
const TYPES = { plan: "Training plans", tool: "Tools", ebook: "Ebooks", group: "Groups" } as const;
const searchItems: ResourceItem[] = [
  ...trainingPlans.map((r) => ({ ...r, kind: "Training plan", type: TYPES.plan })),
  { ...CALCULATOR, image: undefined, kind: "Tool", type: TYPES.tool },
  ...ebooks.map((r) => ({ ...r, kind: "Ebook", type: TYPES.ebook })),
  ...communities.map((r) => ({ ...r, kind: "Facebook group", type: TYPES.group })),
].map((r) => ({
  id: r.href, href: r.href, title: r.title, excerpt: r.description, image: r.image, kind: r.kind, external: true,
  text: resourceText(r.title, r.description, r.kind), values: { type: [r.type] },
}));
const searchFilters = [{ key: "type", label: "Type", allLabel: "All types", options: Object.values(TYPES) }];

export default function FreePage() {
  return (
    <>
      {/* Hero */}
      <div className="bg-primary text-white py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-bold mb-3">
            Free Resources
          </h1>
          <p className="text-white/70 max-w-2xl text-lg">
            Training plans, ebooks, tools, and community — everything you need to develop your player, completely free.
          </p>
        </div>
      </div>

      <ResourceSearch items={searchItems} filters={searchFilters} noun="free resource" nounPlural="free resources"
        placeholder="Search free plans, ebooks and groups" className="pt-8 [&>ul]:pb-16 [&>.snm-site:last-child]:pb-16" innerClassName="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Training Plans */}
        <div className="bg-surface py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-accent block mb-3">Training Plans</span>
              <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-bold mb-3">Free Training Plans</h2>
              <p className="text-muted text-lg max-w-xl mx-auto">
                Structured plans delivered to your inbox. Just press play and train.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {trainingPlans.map((plan) => (
                <div key={plan.title} className="bg-white rounded-2xl border border-border overflow-hidden hover:shadow-lg transition-shadow flex flex-col">
                  {plan.image ? (
                    <img src={plan.image} alt={plan.title} className="w-full aspect-[16/10] object-cover" />
                  ) : (
                    <div className="w-full aspect-[16/10] bg-gradient-to-br from-primary to-primary-light flex items-center justify-center">
                      <div className="text-center text-white p-5">
                        <div className="text-3xl font-extrabold leading-tight">{plan.overlay?.big.split(" ").map((w, i) => (
                          <span key={i}>{i > 0 && " "}<span className={w === "30-DAY" || w === "100+" ? "text-accent" : ""}>{w}</span></span>
                        ))}</div>
                        <div className="text-sm uppercase tracking-widest opacity-80 mt-1">{plan.overlay?.small}</div>
                      </div>
                    </div>
                  )}
                  <div className="p-6 flex flex-col flex-1">
                    <h3 className="font-[family-name:var(--font-display)] font-bold text-lg mb-2">{plan.title}</h3>
                    <p className="text-muted text-sm mb-5 flex-1">{plan.description}</p>
                    <a
                      href={plan.href}
                      target="_blank"
                      className="block w-full py-3 rounded-xl bg-accent text-white text-center font-semibold hover:bg-accent-hover transition-colors text-sm"
                    >
                      Get Free Plan &rarr;
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Age Group Calculator */}
        <div className="bg-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-white rounded-2xl border border-border overflow-hidden">
              <div className="grid md:grid-cols-[280px_1fr] gap-8 md:gap-12 p-8 md:p-12 items-center">
                <div className="bg-gradient-to-br from-primary to-primary-light rounded-2xl p-8 flex flex-col items-center justify-center aspect-square max-w-[280px] mx-auto w-full">
                  <span className="text-7xl mb-3">&#9917;</span>
                  <span className="text-white text-2xl font-bold text-center leading-tight">
                    Age Group<br /><span className="text-accent">Calculator</span>
                  </span>
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-accent block mb-3">Calculator</span>
                  <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-bold mb-4">{CALCULATOR.title}</h2>
                  <p className="text-muted text-lg mb-8 leading-relaxed">
                    Find the correct U6, U8, U10 age group for any season. Get instant results for all three formation cycles.
                  </p>
                  <a
                    href="https://www.anytime-soccer.com/calculator"
                    target="_blank"
                    className="inline-block px-8 py-4 rounded-xl bg-accent text-white font-semibold hover:bg-accent-hover transition-colors text-lg"
                  >
                    Calculate Age Group &rarr;
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ebooks */}
        <div className="bg-surface py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-accent block mb-3">Ebooks & Guides</span>
              <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-bold mb-3">Free Ebooks for Parents & Coaches</h2>
              <p className="text-muted text-lg max-w-xl mx-auto">
                Practical guides packed with tips from a passionate soccer parent and coach.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {ebooks.map((book) => (
                <div key={book.title} className="bg-white rounded-2xl border border-border overflow-hidden hover:shadow-lg transition-shadow flex flex-col">
                  <img src={book.image} alt={book.title} className="w-full aspect-[16/10] object-cover" />
                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="font-[family-name:var(--font-display)] font-bold text-base mb-2">{book.title}</h3>
                    <p className="text-muted text-sm mb-4 flex-1">{book.description}</p>
                    <a
                      href={book.href}
                      target="_blank"
                      className="block w-full py-2.5 rounded-xl bg-accent text-white text-center font-semibold hover:bg-accent-hover transition-colors text-sm"
                    >
                      Download &rarr;
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Community */}
        <div className="bg-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-accent block mb-3">Community</span>
              <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-bold mb-3">Join Our Free Communities</h2>
              <p className="text-muted text-lg max-w-xl mx-auto">
                Connect with thousands of parents and coaches navigating the youth soccer journey.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {communities.map((group) => (
                <div key={group.title} className="bg-white rounded-2xl border border-border overflow-hidden hover:shadow-lg transition-shadow">
                  <img src={group.image} alt={group.title} className="w-full aspect-video object-cover" />
                  <div className="p-6 text-center">
                    <h3 className="font-[family-name:var(--font-display)] font-bold text-lg mb-2">{group.title}</h3>
                    <p className="text-muted text-sm mb-4">{group.description}</p>
                    <a
                      href={group.href}
                      target="_blank"
                      className="inline-block px-6 py-2.5 rounded-xl bg-accent text-white font-semibold hover:bg-accent-hover transition-colors text-sm"
                    >
                      Join Group &rarr;
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </ResourceSearch>

      {/* Final CTA */}
      <div className="bg-primary py-16">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-bold text-white mb-4">
            Ready for the Full Training Experience?
          </h2>
          <p className="text-white/80 text-lg mb-8">
            Access 5,000+ follow-along training videos and take your player&apos;s development to the next level.
          </p>
          <a
            href="https://www.anytime-soccer.com/pricing"
            target="_blank"
            className="inline-block px-8 py-4 rounded-xl bg-white text-primary font-semibold hover:bg-surface transition-colors text-lg"
          >
            Join for Free &rarr;
          </a>
        </div>
      </div>
    </>
  );
}
