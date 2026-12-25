import { answersLine, getRequest, listUrl } from "@/lib/best-fit/requests";
import { verifyToken } from "@/lib/best-fit/token";
import { GUIDES } from "@/lib/best-fit/shared";

// "Download the PDF" on the confirmed list pages (Neil 2026-12-24: after confirming they see the page
// and get a PDF). Same PDF as the list email's attachment. Link token kind "v"; confirmed lists only.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const id = verifyToken("v", new URL(req.url).searchParams.get("t"));
  if (!id || id === "expired") return new Response("That link didn't work.", { status: 400 });
  const row = await getRequest(id).catch(() => null);
  if (!row || !row.confirmed_at) return new Response("We couldn't find your list.", { status: 404 });
  try {
    const { listPdfHtml, renderListPdf } = await import("@/lib/best-fit/list-pdf");
    const pdf = await renderListPdf(await listPdfHtml({ guide: row.guide, matches: row.matches, answersLine: answersLine(row.answers, row.guide), listUrl: listUrl(row.id) }));
    const noun = GUIDES[row.guide]?.noun ?? "clubs";
    return new Response(new Uint8Array(pdf), {
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="Best-Fit-${noun.charAt(0).toUpperCase()}${noun.slice(1)}.pdf"`,
        "cache-control": "private, no-store",
        "x-robots-tag": "noindex",
      },
    });
  } catch (err) {
    console.error("[best-fit] PDF download failed", err);
    return new Response("The PDF isn't ready. Please try again in a minute.", { status: 500 });
  }
}
