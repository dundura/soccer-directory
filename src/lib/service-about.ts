// The About text of a Products & Services page, dressed up at display time only (Neil 2027-01-01:
// "make call out text"). The owner's saved words never change:
//   - a short first sentence becomes the call-out line
//   - a paragraph that is only links ("Download: App Store | Google Play.") becomes buttons
//   - a closing disclaimer is set small
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function serviceAbout(text: string, callout = true): string {
  let html = /<[a-z][\s\S]*>/i.test(text)
    ? text
    : text.trim().split(/\n{2,}/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");

  html = html.replace(/<p[^>]*>((?:(?!<\/p>)[\s\S])*)<\/p>/gi, (all, inner: string) => {
    const links = inner.match(/<a\s[^>]*>[\s\S]*?<\/a>/gi);
    if (links) {
      const label = inner.replace(/<a\s[^>]*>[\s\S]*?<\/a>/gi, " ").replace(/<[^>]*>|&nbsp;|[|,.:;·•\s]|\band\b|\bor\b/gi, "");
      if (/^(download|getit|availableon|links?|website)?$/i.test(label)) return `<div class="svc-links">${links.join("")}</div>`;
    }
    if (/does not imply|for illustration|illustrative/i.test(inner)) return `<p class="svc-note">${inner}</p>`;
    return all;
  });

  if (callout) {
    html = html.replace(/^(\s*)<p[^>]*>([^<]{12,120}?[.!?])\s+(?=[A-Z0-9"'“])/, '$1<p class="svc-callout">$2</p><p>');
  }
  return html;
}
