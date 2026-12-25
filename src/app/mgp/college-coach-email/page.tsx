// myguestplayers.com/college-coach-email: a short email a player can copy and send to a college coach.
// Linked from the college best-fit follow-up email 2 ("Get the coach email", Neil 2026-12-25).
import { MgpPage } from "@/components/mgp/mgp-ui";
import { mgpMetadata } from "@/lib/mgp-metadata";
import { COLLEGE_COACH_EMAIL, CopyNote } from "../coach-note/copy-note";

export const metadata = mgpMetadata({
  host: "mgp", path: "/college-coach-email", title: "What to say to a college coach: an email you can copy",
  description: "A short, simple email to send a college soccer coach. Fill in your details, copy it and send it.",
  image: "home",
});

export default function CollegeCoachEmailPage() {
  return (
    <MgpPage>
      <div className="max-w-2xl mx-auto py-6">
        <h1 className="text-3xl font-bold mb-3 text-[#0f3154]">A short email for a college coach.</h1>
        <p className="text-[#52667b] mb-6">College coaches get hundreds of emails. A short one gets read. Change the parts in [brackets], then copy it into an email.</p>
        <div className="mg-panel p-5 sm:p-6 mb-8">
          <CopyNote text={COLLEGE_COACH_EMAIL} label="Your email." button="Copy email" rows={10} />
        </div>
        <h2 className="text-xl font-bold mb-2 text-[#0f3154]">Tips for your email.</h2>
        <ul className="list-disc pl-5 text-[#52667b] space-y-1 mb-8">
          <li>Keep it short. A coach should read it in under a minute.</li>
          <li>Put your grad year, position and club team in the subject line.</li>
          <li>Add a short highlight video. Two to three minutes is plenty.</li>
          <li>Say where the coach can watch you play next.</li>
          <li>Send one email per coach, with the coach&rsquo;s name in it.</li>
        </ul>
        <h2 className="text-xl font-bold mb-2 text-[#0f3154]">Play where coaches are watching.</h2>
        <p className="text-[#52667b] mb-4">A guest spot on a showcase team puts you in front of college coaches.</p>
        <a href="/browse" className="mg-btn mg-navy">Find guest spots</a>
      </div>
    </MgpPage>
  );
}
