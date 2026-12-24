import { Info } from "lucide-react";
import type { Metadata } from "next";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { BestFit } from "@/components/best-fit/best-fit";
import { BestFitEmailForm } from "@/components/best-fit/email-form";
import { BackLink, ExtraCard, GuestCta, MatchList } from "@/components/best-fit/match-list";
import { bestFit, isWired } from "@/lib/best-fit/match";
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

/** The "Get all 10 by email" line, per guide (designs 06 + 07). */
function mailBlurb(guide: string, by: number): string | undefined {
  if (guide === "tournaments") return "Your list of 10 tournaments that fit your team, with dates, fees, guest-player rules and a link to every event.";
  if (guide === "collegeclub") return "Your list of 10 college club soccer programs, with their national results and how to try out.";
  if (guide === "world") return "Your full list of 10 academies, with how US players get seen at each one.";
  if (guide === "mlsnext" || guide === "indep") return `Your full list of 10 ${guide === "indep" ? "academies" : "MLS NEXT clubs"}, with their division, why each one fits and a link to every page.`;
  if (guide === "clubs") return "Your list of the 10 best-fit clubs near you, with their levels, ages and a link to every club.";
  if (guide === "college") return `Your list of 10 college programs to look at, plus your recruiting timeline${by ? ` for the class of ${by}` : ""} and the coach email template.`;
  return undefined;
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BestFitPage({ searchParams }: Props) {
  const q = await searchParams;
  const guideKey = String(q.guide ?? "");
  const answers = parseAnswers(guideKey, q);
  const fromRaw = String(q.from ?? "");
  const from = FROM_RE.test(fromRaw) ? fromRaw : undefined;
  const result = answers ? bestFit(guideKey, answers) : null;
  const ui = GUIDES[result?.guide ?? guideKey] ?? GUIDES.ecnl;

  // "Anywhere in my state" can come back empty (no clubs in the state or just over the border).
  const noneInState = !!answers && !!result && result.matches.length === 0 && answers.tr === "state";
  if (!answers || !result || result.matches.length === 0) {
    return (
      <MgpPage bare>
        {/* Photo hero (boys kit, same art as the "Before we dive in" card): the page was text-only before. */}
        <div className="bfz bfr-hero"><div className="bfr bfr-hero-in">
          <p className="bfr-kicker">Find my best fit</p>
          <h1>{answers && !isWired(guideKey) ? `Your ${GUIDES[guideKey].name} are coming soon` : noneInState ? `No ${GUIDES[guideKey]?.name ?? "clubs"} in your area yet` : answers ? "We couldn't place that zip code" : "Let's find your best fit."}</h1>
          <p className="bfr-answers">{answers && !isWired(guideKey) ? "This guide's matches go live with the guide. Thanks for answering!" : noneInState ? "There are none in your state or just over the border. Change your answers and pick a wider travel distance to see the closest ones." : answers ? "Try a nearby zip code, or choose your state instead." : `Answer ${GUIDES[guideKey] ? GUIDES[guideKey].steps.filter((x) => x !== GUIDES[guideKey].optional).length : 5} quick questions to see your top matches.`}</p>
          <BestFit guide={GUIDES[guideKey] ? guideKey : "ecnl"} from={from} variant="button" label={answers ? "Change my answers" : "Find my best fit"} initial={answers ?? undefined} />
        </div></div>
      </MgpPage>
    );
  }

  const top = result.matches.slice(0, 3);
  return (
    <MgpPage bare>
      <div className="bfr-wrap"><div className="bfz bfr">
        <p className="bfr-kicker">Your best fit</p>
        <h1>Your top 3 {ui.name}</h1>
        <div className="bfr-answers">
          <span>{answersLine(answers, result.guide)}</span>
          <BestFit guide={guideKey} from={from} variant="button" label="Change my answers" initial={answers} />
        </div>
        {result.notes.map((n) => <p key={n} className="bfr-note"><Info size={20} strokeWidth={1.9} aria-hidden="true" />{n}</p>)}
        <MatchList matches={top} />
        {result.extra && (
          <ExtraCard title={result.extra.title} m={result.extra.match} from={answers.loc} />
        )}
        {result.matches.length > 3 && <BestFitEmailForm guide={guideKey} answers={answers} from={from} noun={ui.name} count={result.matches.length} blurb={mailBlurb(result.guide, answers.by)?.replace(/\b10\b/, String(result.matches.length))} />}
        <GuestCta guide={result.guide} />
        {from && <BackLink href={from} />}
      </div></div>
    </MgpPage>
  );
}
