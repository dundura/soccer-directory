// Live "312 / 500" counter shown under a limited field.
export function CharCount({ n, max, id }: { n: number; max: number; id?: string }) {
  const over = n > max;
  return (
    <p id={id} aria-live="polite" className={`mt-1 text-right text-sm ${over ? "text-accent font-bold" : "text-muted"}`}>
      {n} / {max}{over ? " (too long)" : ""}
    </p>
  );
}
