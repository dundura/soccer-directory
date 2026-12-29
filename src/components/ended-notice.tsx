// Ended camps, tournaments and special events say so on their own page: a notice above the description
// and a grey "Event ended" button where Register was. Contact stays, so parents can ask about next dates.
export function EndedNotice({ noun, dates }: { noun: string; dates?: string }) {
  return (
    <p role="status" className="my-4 rounded-lg border border-gray-300 bg-gray-100 px-4 py-3 text-[15px] font-bold text-gray-700">
      This {noun} has ended.{dates && <span className="font-normal"> Dates: {dates}</span>}
    </p>
  );
}

export function EndedButton({ className = "" }: { className?: string }) {
  return (
    <button type="button" disabled className={`cursor-not-allowed whitespace-nowrap rounded-lg bg-gray-300 px-5 py-[11px] text-sm font-bold text-gray-600 ${className}`}>
      Event ended
    </button>
  );
}
