// Tournament logo (Neil 2026-12-24): the event's logo from public/blog-tournaments/logos, or a navy
// initials badge when there is none. Plain component (no hooks), so server and client parts both use it.
export function TournamentLogo({ src, name, size, className, eager }: { src: string | null | undefined; name: string; size: number; className?: string; eager?: boolean }) {
  const cls = `tm-logo${className ? ` ${className}` : ""}`;
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className={cls} src={src} alt="" width={size} height={size} loading={eager ? "eager" : "lazy"} decoding="async" />;
  }
  const w = name.replace(/\(.*?\)/g, "").split(/[^A-Za-z0-9]+/).filter((x) => x && !/^(the|of|and|by|at|for|presented|formerly)$/i.test(x));
  const ini = (w.length > 1 ? w.slice(0, 3).map((x) => x[0]) : [w[0]?.slice(0, 2) ?? "?"]).join("").toUpperCase();
  return (
    <span className={`${cls} tm-ini`} style={{ width: size, height: size, fontSize: Math.round(size * (ini.length > 2 ? 0.3 : 0.38)) }} aria-hidden="true">
      {ini}
    </span>
  );
}
