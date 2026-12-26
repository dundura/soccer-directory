/** Hero photo position "X% Y%" (0-100 each), as the owner set it (Neil 2026-12-26). */
export const HERO_POS_RE = /^(\d{1,3}(?:\.\d)?)% (\d{1,3}(?:\.\d)?)%$/;

export function heroPosOrUndefined(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const m = HERO_POS_RE.exec(v);
  return m && +m[1] <= 100 && +m[2] <= 100 ? v : undefined;
}
