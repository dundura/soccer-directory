// Split article HTML in two at the paragraph end nearest the middle, so a box can sit
// between the halves (Neil 2026-12-20: the skill moves form in the middle of every blog).
// Only splits where every <div>, list, table, blockquote and section opened before it is closed.
export function splitMiddle(html: string): [string, string] | null {
  if (!html) return null;
  const ends = [...html.matchAll(/<\/p>/gi)].map((m) => m.index! + m[0].length);
  const balanced = (upTo: number) => {
    const part = html.slice(0, upTo);
    return ["div", "ul", "ol", "table", "blockquote", "section", "figure", "aside"].every((t) => {
      const open = (part.match(new RegExp(`<${t}\\b`, "gi")) || []).length;
      const close = (part.match(new RegExp(`</${t}>`, "gi")) || []).length;
      return open === close;
    });
  };
  const ok = ends.filter((i) => i > html.length * 0.25 && i < html.length * 0.8 && balanced(i));
  if (!ok.length) return null;
  const mid = html.length / 2;
  const at = ok.reduce((b, i) => (Math.abs(i - mid) < Math.abs(b - mid) ? i : b), ok[0]);
  return [html.slice(0, at), html.slice(at)];
}
