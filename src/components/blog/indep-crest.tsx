// Independent MLS NEXT club crest (split from club-crest.tsx when merged with the GA version). A club's crest (Neil's rule: logos everywhere), or its initials in a navy circle when there is no crest.
import { clubInitials } from "@/data/mlsnext-independent";

export function IndepCrest({ src, name, size = 28, className = "bl-crest", eager = false }: { src: string | null; name: string; size?: number; className?: string; eager?: boolean }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={className} src={src} alt="" width={size} height={size} loading={eager ? "eager" : "lazy"} decoding="async" />;
  }
  return (
    <span className={`${className} bl-crest-i`} aria-hidden="true" style={{ width: size, height: size }}>
      {clubInitials(name)}
    </span>
  );
}
