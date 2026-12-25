// myguestplayers.com/coach-note: a short note a parent can copy and send to a coach.
// Linked from best-fit follow-up email 2 ("Get the coach note", Neil 2026-12-25).
import { MgpPage } from "@/components/mgp/mgp-ui";
import { mgpMetadata } from "@/lib/mgp-metadata";
import { CopyNote } from "./copy-note";

export const metadata = mgpMetadata({
  host: "mgp", path: "/coach-note", title: "What to say to a coach: a note you can copy",
  description: "A short, simple note to send a youth soccer coach. Fill in your player's details, copy it and send it.",
  image: "home",
});

export default function CoachNotePage() {
  return (
    <MgpPage>
      <div className="max-w-2xl mx-auto py-6">
        <h1 className="text-3xl font-bold mb-3 text-[#0f3154]">A short note for the coach.</h1>
        <p className="text-[#52667b] mb-6">Coaches get a lot of emails. A short note gets read. Change the parts in [brackets], then copy it into an email or the club&rsquo;s contact form.</p>
        <div className="mg-panel p-5 sm:p-6 mb-8">
          <CopyNote />
        </div>
        <h2 className="text-xl font-bold mb-2 text-[#0f3154]">Tips for your note.</h2>
        <ul className="list-disc pl-5 text-[#52667b] space-y-1 mb-8">
          <li>Keep it short. Three or four lines is plenty.</li>
          <li>Say your player&rsquo;s birth year and position.</li>
          <li>Ask the coach to come watch, and say when and where.</li>
          <li>Send one note per coach, with the coach&rsquo;s name in it.</li>
        </ul>
        <h2 className="text-xl font-bold mb-2 text-[#0f3154]">Get seen by more coaches.</h2>
        <p className="text-[#52667b] mb-4">A guest spot at a tournament puts your player in front of new coaches.</p>
        <a href="/browse" className="mg-btn mg-navy">Find guest spots</a>
      </div>
    </MgpPage>
  );
}
