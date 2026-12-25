import { FileDown, Info } from "lucide-react";
import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { GuestCta, MatchList } from "@/components/best-fit/match-list";
import { answersLine, getRequest } from "@/lib/best-fit/requests";
import { verifyToken } from "@/lib/best-fit/token";
import { GUIDES, answersQuery } from "@/lib/best-fit/shared";
import "@/components/best-fit/best-fit.css";

// "See my matches" from the best-fit list email (Neil 2026-12-24): the saved, confirmed list in full,
// with no email step. Link token kind "v" (no expiry).
export const metadata: Metadata = {
  title: { absolute: "Your best-fit list | MyGuestPlayers" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ t?: string }> };

function Message({ title, text }: { title: string; text: string }) {
  return (
    <MgpPage bare>
      <div className="bfr-wrap"><div className="bfz bfr">
        <p className="bfr-kicker">Find my best fit</p>
        <h1>{title}</h1>
        <p className="bfr-answers">{text}</p>
        <a className="bfr-btn" href="/blog">Browse the guides</a>
      </div></div>
    </MgpPage>
  );
}

export default async function BestFitListPage({ searchParams }: Props) {
  const { t } = await searchParams;
  const id = verifyToken("v", t);
  if (!id || id === "expired") return <Message title="That link didn't work" text="Please use the button in your email, or run the Find my best fit questions again." />;
  const row = await getRequest(id).catch((e) => { console.error("[best-fit] list page failed", e); return null; });
  if (!row || !row.confirmed_at) return <Message title="We couldn't find your list" text="Please run the Find my best fit questions again." />;
  const ui = GUIDES[row.guide] ?? GUIDES.ecnl;
  const change = `/best-fit?${answersQuery(row.guide, row.answers, row.from_slug ?? undefined)}`;
  return (
    <MgpPage bare>
      <div className="bfr-wrap"><div className="bfz bfr">
        <p className="bfr-kicker">Find my best fit</p>
        <h1>Your {row.matches.length} best-fit {ui.name}</h1>
        <p className="bfr-answers">{answersLine(row.answers, row.guide)}</p>
        <p><a className="bfr-btn" href={`/api/best-fit/pdf?t=${encodeURIComponent(t ?? "")}`}><FileDown size={18} strokeWidth={2.2} aria-hidden="true" style={{ marginRight: 8 }} />Download the PDF</a></p>
        {row.notes.map((n) => <p key={n} className="bfr-note"><Info size={20} strokeWidth={1.9} aria-hidden="true" />{n}</p>)}
        <MatchList matches={row.matches} all />
        <p className="bfr-answers"><a href={change}>Change my answers</a></p>
        <GuestCta guide={row.guide} />
      </div></div>
    </MgpPage>
  );
}
