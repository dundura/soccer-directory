// Catch typos in common email domains ("hotmail.comj", "gmial.com", "yahoo.con") before we send
// (Neil 2026-12-24: a typo'd address bounced and the confirm email never arrived). Shared by the
// wizard's email form (shows "Did you mean …?") and the submit route (rejects the typo). Client-safe.

const DOMAINS = [
  "gmail.com", "googlemail.com", "yahoo.com", "ymail.com", "rocketmail.com", "hotmail.com", "outlook.com",
  "live.com", "msn.com", "aol.com", "icloud.com", "me.com", "mac.com", "comcast.net", "verizon.net",
  "att.net", "sbcglobal.net", "bellsouth.net", "charter.net", "cox.net", "earthlink.net", "protonmail.com",
  "proton.me", "mail.com", "email.com", "gmx.com", "yahoo.ca", "hotmail.ca", "yahoo.co.uk", "hotmail.co.uk",
  "anytime-soccer.com",
];
// Endings that are almost always a slip of the finger for .com / .net.
const BAD_TLD: Record<string, string> = {
  con: "com", cmo: "com", ocm: "com", comm: "com", comj: "com", cpm: "com", vom: "com", xom: "com", coom: "com",
  cm: "com", om: "com", "com.com": "com", nett: "net", ner: "net", nte: "net",
};

/** Optimal string alignment distance (insert, delete, change, swap two letters). */
function distance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** The corrected address if the domain looks like a typo of a common one, else null. */
export function suggestEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  const at = email.lastIndexOf("@");
  if (at < 1) return null;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (!domain || DOMAINS.includes(domain)) return null;
  const dot = domain.indexOf(".");
  const name = dot < 0 ? domain : domain.slice(0, dot);
  const tld = dot < 0 ? "" : domain.slice(dot + 1);
  const fixTld = (t: string) => BAD_TLD[t] ?? t;

  // A common provider with a near-miss name and/or a mistyped ending: "gmial.com", "hotmail.comj", "yahoo.con".
  let best: string | null = null, bestD = 99;
  for (const c of DOMAINS) {
    const cDot = c.indexOf(".");
    const cName = c.slice(0, cDot), cTld = c.slice(cDot + 1);
    if (fixTld(tld) !== cTld && !(tld === "" || tld === "co" && cTld === "com")) continue;
    const d = distance(name, cName);
    if (d < bestD && d <= (cName.length >= 6 ? 2 : cName.length >= 4 ? 1 : 0)) { bestD = d; best = c; }
  }
  if (best) return `${local}@${best}`;

  // Any other domain with a mistyped ending (".con", ".comj").
  if (tld && BAD_TLD[tld]) return `${local}@${name}.${BAD_TLD[tld]}`;
  const last = domain.slice(domain.lastIndexOf(".") + 1);
  if (BAD_TLD[last] && last !== tld) return `${local}@${domain.slice(0, -last.length)}${BAD_TLD[last]}`;
  return null;
}
