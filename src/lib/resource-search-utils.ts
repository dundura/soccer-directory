// Server-safe helpers for building ResourceSearch items (src/components/resource-search.tsx is client-only).

/** Lower-cased search text from any mix of fields. */
export function resourceText(...parts: (string | null | undefined | string[])[]): string {
  return parts.flat().filter(Boolean).join(" ").toLowerCase();
}

/** Unique sorted non-empty values, for dropdown options. */
export function uniqueValues(list: (string | null | undefined)[]): string[] {
  return [...new Set(list.filter((x): x is string => !!x && !!x.trim()))].sort((a, b) => a.localeCompare(b));
}
