import { Info } from "lucide-react";
import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { GuestCta, MatchList } from "@/components/best-fit/match-list";
import { confirmRequest, markListSent, sendList } from "@/lib/best-fit/requests";
import { verifyToken } from "@/lib/best-fit/token";
import { GUIDES } from "@/lib/best-fit/shared";
import "@/components/best-fit/best-fit.css";

// Confirm link from the best-fit confirm email (double opt-in): marks the request confirmed, sends the
// list of 10 once, and shows the 10 here too.
export const metadata: Metadata = {
  title: { absolute: "Confirmed | MyGuestPlayers" },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";
// The first visit renders the list PDF in headless Chromium before the email goes.
export const maxDuration = 60;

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

export default async function BestFitConfirmPage({ searchParams }: Props) {
  const { t } = await searchParams;
  const id = verifyToken("c", t);
  if (id === "expired") return <Message title="This link has expired" text="Confirm links last 7 days. Run the Find my best fit questions again and we'll send a fresh one." />;
  if (!id) return <Message title="That link didn't work" text="Please use the button in your email, or run the Find my best fit questions again." />;
  const res = await confirmRequest(id).catch((e) => { console.error("[best-fit] confirm failed", e); return null; });
  if (!res) return <Message title="We couldn't find your list" text="Please run the Find my best fit questions again." />;
  const { row, first } = res;
  if (first) {
    try { await sendList(row); await markListSent(row.id); } catch (e) { console.error("[best-fit] list email failed", e); }
  }
  const ui = GUIDES[row.guide] ?? GUIDES.ecnl;
  return (
    <MgpPage bare>
      <div className="bfr-wrap"><div className="bfz bfr">
        <p className="bfr-kicker">Confirmed</p>
        <h1>Confirmed! Your list is on its way</h1>
        <p className="bfr-answers">Here are your {row.matches.length} best-fit {ui.name}{row.first_name ? `, ${row.first_name}` : ""}. We&apos;ve emailed them to you too.</p>
        {row.notes.map((n) => <p key={n} className="bfr-note"><Info size={20} strokeWidth={1.9} aria-hidden="true" />{n}</p>)}
        <MatchList matches={row.matches} all />
        <GuestCta guide={row.guide} />
      </div></div>
    </MgpPage>
  );
}
