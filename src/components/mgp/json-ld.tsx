// Structured data (JSON-LD) tag for the MyGuestPlayers pages (Neil, 2026-12-17).
// "<" is escaped so user-written text can never close the script tag.
export function JsonLd({ data }: { data: object | object[] | null | undefined }) {
  if (!data || (Array.isArray(data) && data.length === 0)) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
