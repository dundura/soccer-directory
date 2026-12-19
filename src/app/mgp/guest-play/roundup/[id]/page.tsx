// A dated roundup of guest player listings, grouped by state, for Neil to share in the Facebook
// group (Neil 2026-12-19). The list lives in src/lib/mgp-roundups.ts; each listing is read live.
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getGuestPostBySlug } from "@/lib/db";
import { getRoundup, MGP_ROUNDUPS } from "@/lib/mgp-roundups";
import { hasEnded } from "@/lib/listing-dates";
import { MgpPage, MgpHero, MgpEyebrow, metaLine } from "@/components/mgp/mgp-ui";
import { ShareButton } from "@/components/mgp/share";
import { AlertSignup } from "@/components/mgp/alert-signup";
import type { GuestPost } from "@/lib/types";

export const revalidate = 600;

type Props = { params: Promise<{ id: string }> };

export function generateStaticParams() {
  return MGP_ROUNDUPS.map((r) => ({ id: r.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const r = getRoundup(id);
  if (!r) return {};
  const { ogMeta } = await import("@/lib/og");
  return ogMeta(`${r.title} | MyGuestPlayers`, r.layout === "cards" ? r.intro : `${r.slugs.length} teams looking for guest players. ${r.intro}`, r.ogImage ?? null, `/guest-play/roundup/${id}`);
}

const ageGender = (p: GuestPost) => [p.ageGroup, p.gender].filter(Boolean).join(" ");
const stateOf = (p: GuestPost) => {
  const s = (p.location || "").trim();
  return /^abroad$/i.test(s) ? "International trips" : s || "Other";
};

export default async function RoundupPage({ params }: Props) {
  const { id } = await params;
  const r = getRoundup(id);
  if (!r) notFound();
  const posts = (await Promise.all(r.slugs.map((s) => getGuestPostBySlug(s).catch(() => null)))).filter((p): p is GuestPost => !!p);

  // Group by state, A to Z, with international trips last.
  const groups = new Map<string, GuestPost[]>();
  for (const p of posts) {
    const k = r.groupBy?.[p.slug] || stateOf(p);
    groups.set(k, [...(groups.get(k) || []), p]);
  }
  // Roundups with their own sections keep the order they are listed in.
  const order = r.groupBy ? [...groups.keys()] : [...groups.keys()].sort((a, b) => (a === "International trips" ? 1 : b === "International trips" ? -1 : a.localeCompare(b)));
  const open = posts.filter((p) => !p.filledAt && !hasEnded({ endsAt: p.endsAt, dates: p.eventDates })).length;

  return (
    <MgpPage hero={
      <MgpHero>
        <MgpEyebrow tone="light">{r.eyebrow || "Guest player roundup"}</MgpEyebrow>
        <h1 className="text-3xl sm:text-[40px] font-bold leading-tight text-white">{r.title}</h1>
        <p className="mt-3 text-[17px] text-white/85 max-w-[680px]">{r.intro}</p>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <span className="text-[15px] font-semibold text-white/90">{posts.length} {r.groupBy ? "trips" : "teams"} · {open} still open</span>
          <ShareButton path={`/guest-play/roundup/${id}`} />
        </div>
      </MgpHero>
    }>
      {order.length > 1 && <nav aria-label="Jump to a section" className="flex flex-wrap gap-2 mb-8">
        {order.map((k) => (
          <a key={k} href={`#${k.toLowerCase().replace(/[^a-z]+/g, "-")}`} className="rounded-full border border-[#D5DFEA] px-3 py-1.5 text-sm font-semibold text-primary hover:border-accent hover:text-accent">
            {k} ({groups.get(k)!.length})
          </a>
        ))}
      </nav>}
      {order.map((k) => (
        <section key={k} id={k.toLowerCase().replace(/[^a-z]+/g, "-")} className="mb-9 scroll-mt-24">
          <h2 className="text-xl sm:text-2xl font-bold text-primary mb-3">{k}</h2>
          {r.layout === "cards" ? (
            <ul className="grid gap-5 sm:grid-cols-2">
              {groups.get(k)!.map((p) => {
                const ended = !p.filledAt && hasEnded({ endsAt: p.endsAt, dates: p.eventDates });
                const photo = p.photos?.[0];
                return (
                  <li key={p.slug}>
                    <Link href={`/guest-play/posts/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E2E8F0] bg-white hover:border-accent">
                      <span className="relative block aspect-[16/9] bg-primary">
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <span className="absolute inset-0 flex items-center justify-center text-3xl font-extrabold tracking-tight text-white">{k}</span>
                        )}
                      </span>
                      <span className="flex flex-1 flex-col px-4 sm:px-5 py-4">
                        <span className="block text-[17px] sm:text-lg font-bold leading-snug text-primary">{p.title}</span>
                        <span className="block mt-1 text-[15px] text-muted">{metaLine([ageGender(p), p.eventName, p.eventDates])}</span>
                        <span className={`mt-3 self-start rounded-full px-3 py-1 text-sm font-bold ${p.filledAt || ended ? "bg-gray-100 text-gray-500" : "bg-accent text-white"}`}>
                          {p.filledAt ? "Filled" : ended ? "Ended" : "View trip"}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
          <ul className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0]">
            {groups.get(k)!.map((p) => {
              const ended = !p.filledAt && hasEnded({ endsAt: p.endsAt, dates: p.eventDates });
              return (
                <li key={p.slug}>
                  <Link href={`/guest-play/posts/${p.slug}`} className="flex items-start justify-between gap-4 px-4 sm:px-5 py-4 hover:bg-[#F5F8FC]">
                    <span className="min-w-0">
                      <span className="block text-[17px] sm:text-lg font-bold leading-snug text-primary">{p.title}</span>
                      <span className="block mt-1 text-[15px] text-muted">{metaLine([ageGender(p), p.eventName, p.eventDates])}</span>
                    </span>
                    <span className={`shrink-0 mt-0.5 rounded-full px-3 py-1 text-sm font-bold ${p.filledAt || ended ? "bg-gray-100 text-gray-500" : "bg-accent text-white"}`}>
                      {p.filledAt ? "Filled" : ended ? "Ended" : "View"}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          )}
        </section>
      ))}
      <div className="border-t border-gray-200 pt-8">
        <h2 className="text-xl font-bold text-primary mb-2">Get new opportunities by email</h2>
        <p className="text-[16px] text-muted mb-4">Pick your state and we’ll email you when a team near you is looking for players.</p>
        <Suspense fallback={null}><AlertSignup defaultKind="team" compact /></Suspense>
      </div>
    </MgpPage>
  );
}
