import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BestFit } from "@/components/best-fit/best-fit";
import { BestFitEmailForm } from "@/components/best-fit/email-form";
import { GuestCta, MatchCard, MatchList } from "@/components/best-fit/match-list";
import { bestFit } from "@/lib/best-fit/match";
import { answersLine } from "@/lib/best-fit/requests";
import { FROM_RE, GUIDES, parseAnswers } from "@/lib/best-fit/shared";
import "@/components/best-fit/best-fit.css";

// "Find my best fit" results (Neil 2026-12-24): the wizard lands here. Top 3 on screen, all 10 by
// email (double opt-in), "Change my answers", and the guest-player CTA. Answers live in the URL
// (never the name or email). Not for search engines.
export const metadata: Metadata = {
  title: { absolute: "Your best fit | MyGuestPlayers" },
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BestFitPage({ searchParams }: Props) {
  const q = await searchParams;
  const guideKey = String(q.guide ?? "");
  const answers = parseAnswers(guideKey, q);
  const fromRaw = String(q.from ?? "");
  const from = FROM_RE.test(fromRaw) ? fromRaw : undefined;
  const result = answers ? bestFit(guideKey, answers) : null;
  const ui = GUIDES[result?.guide ?? guideKey] ?? GUIDES.ecnl;

  if (!answers || !result || result.matches.length === 0) {
    return (
      <MgpPage bare>
        <div className="bfz bfr">
          <p className="bfr-kicker">Find my best fit</p>
          <h1>{answers ? "We couldn't place that zip code" : "Let's find your best fit"}</h1>
          <p className="bfr-answers">{answers ? "Try a nearby zip code, or choose your state instead." : "Answer 5 quick questions to see your top matches."}</p>
          <BestFit guide={GUIDES[guideKey] ? guideKey : "ecnl"} from={from} variant="button" label={answers ? "Change my answers" : "Find my best fit"} initial={answers ?? undefined} />
        </div>
      </MgpPage>
    );
  }

  const top = result.matches.slice(0, 3);
  return (
    <MgpPage bare>
      <div className="bfz bfr">
        <p className="bfr-kicker">Your best fit</p>
        <h1>Your top 3 {ui.name}</h1>
        <div className="bfr-answers">
          <span>{answersLine(answers, result.guide)}</span>
          <BestFit guide={guideKey} from={from} variant="button" label="Change my answers" initial={answers} />
        </div>
        {result.notes.map((n) => <p key={n} className="bfr-note">{n}</p>)}
        <MatchList matches={top} />
        {result.extra && (
          <div className="bfr-extra">
            <h2>{result.extra.title}</h2>
            <ol className="bfr-list" style={{ marginTop: 0 }}><MatchCard m={result.extra.match} as="h3" /></ol>
          </div>
        )}
        {result.matches.length > 3 && <BestFitEmailForm guide={guideKey} answers={answers} from={from} noun={ui.name} />}
        <GuestCta />
        {from && <a className="bfr-backlink" href={from}>‹ Back to the guide</a>}
      </div>
    </MgpPage>
  );
}
