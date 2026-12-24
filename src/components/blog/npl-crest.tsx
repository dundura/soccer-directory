// Crest with an initials fallback (Neil 2026-12-24: reference guides always show logos). The
// initials badge sits underneath; the crest image is a background layer on top of it, so when the
// file is missing nothing breaks and the initials show. No JS, so it works in server components.
import { nplCrest, nplInitials } from "@/data/npl";

export function NplCrest({ slug, name, size = 28 }: { slug: string; name: string; size?: number }) {
  return (
    <span className="npl-crest" style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }} aria-hidden="true">
      {nplInitials(name)}
      <i style={{ backgroundImage: `url(${nplCrest(slug)})` }} />
    </span>
  );
}
