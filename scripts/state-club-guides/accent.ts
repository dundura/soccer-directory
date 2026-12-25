// Accent color per state guide (Neil 2026-12-25): the state university color from accent-colors.json, with readable
// variants for the approved navy design (AA: 3:1 for large text and headings, 4.5:1 for text on the color).
import fs from "node:fs";
import path from "node:path";

const ACCENTS: Record<string, { hex: string }> = JSON.parse(fs.readFileSync(path.join(process.cwd(), "scripts", "state-club-guides", "accent-colors.json"), "utf8")).states;
const NAVY = "#0f3154";
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`;
const lum = (h: string) => { const [r, g, b] = rgb(h).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const mix = (a: string, b: string, t: number) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
/** Move a color toward `to` until it reaches `min` contrast against `bg`. */
const reach = (c: string, bg: string, min: number, to: string) => { let t = 0, x = c; while (contrast(x, bg) < min && t < 1) { t += 0.02; x = mix(c, to, t); } return x; };
export const NAVY_BASE = NAVY;
export function accentVars(code: string) {
  const acc = ACCENTS[code]?.hex || "#dc373e";
  let fill = acc;
  const on = contrast(fill, "#ffffff") >= contrast(fill, NAVY) ? "#ffffff" : NAVY;
  if (contrast(fill, on) < 4.5) fill = reach(fill, on, 4.5, on === "#ffffff" ? "#000000" : "#ffffff");
  return {
    acc: fill, on,
    h: reach(acc, "#ffffff", 3, "#000000"),
    d: reach(acc, NAVY, 3, "#ffffff"),
    l: mix(acc, "#ffffff", 0.9),
  };
}
