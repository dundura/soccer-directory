// Unit test for the Soccer Near Me -> MyGuestPlayers redirects (src/lib/snm-merge-redirects.ts, used by src/proxy.ts).
// Runs every row of the merge page map CSV: host + method + path -> expected Location + status (or no redirect).
// Usage: node scripts/test-snm-redirects.mjs ["path/to/merge-page-map.csv"]
// No network, no database: it transpiles the two TypeScript modules into a temp folder and imports them.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { transformSync } from "esbuild"; // already installed (Next/Tailwind dependency)

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const csvPath = process.argv[2] || "C:/Users/Neil/Downloads/Claude Marketing/plans/merge-page-map.csv";

// 1. Transpile src/lib/snm-merge-redirects.ts + src/lib/mgp-blog.ts to ESM.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "snm-redirects-"));
for (const name of ["snm-merge-redirects", "mgp-blog"]) {
  const src = fs.readFileSync(path.join(root, "src/lib", `${name}.ts`), "utf8");
  let out = transformSync(src, { loader: "ts", format: "esm", target: "es2022" }).code;
  out = out.replace(/from "\.\/mgp-blog"/g, 'from "./mgp-blog.mjs"');
  fs.writeFileSync(path.join(tmp, `${name}.mjs`), out);
}
const { mergeRedirect } = await import(pathToFileURL(path.join(tmp, "snm-merge-redirects.mjs")).href);

// 2. Minimal CSV reader (quoted fields, commas and quotes inside quotes).
function parseCsv(text) {
  const rows = []; let row = []; let field = ""; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (c === '"') q = false; else field += c; continue; }
    if (c === '"') q = true; else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(field); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((f) => f !== ""));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.replace(/^\uFEFF/, ""), r[i] ?? ""])));
}

const rows = parseCsv(fs.readFileSync(csvPath, "utf8"));
let pass = 0; const fails = [];
function check(label, host, method, u, expected) {
  const r = mergeRedirect(host, method, u.pathname, u.search);
  let ok;
  if (expected === "NONE") ok = r === null;
  else {
    const exp = new URL(expected);
    const got = r ? (r.location.startsWith("/") ? `https://${host}${r.location}` : r.location) : null;
    ok = !!r && r.status === 301 && got === exp.toString();
    if (!ok) fails.push(`${label}: ${method} ${host}${u.pathname}${u.search} -> ${r ? `${r.status} ${r.location}` : "no redirect"} (expected 301 ${expected})`);
    if (ok) pass++;
    return;
  }
  if (ok) pass++; else fails.push(`${label}: ${method} ${host}${u.pathname}${u.search} -> ${r ? `${r.status} ${r.location}` : "no redirect"} (expected no redirect)`);
}

for (const row of rows) {
  const raw = row.example_snm_url.trim();
  const method = raw.startsWith("POST ") ? "POST" : "GET";
  const u = new URL(raw.replace(/^POST /, ""));
  // Next.js strips a trailing slash (308) before the proxy runs; test the path it then sees.
  const pathname = u.pathname.length > 1 ? u.pathname.replace(/\/+$/, "") : u.pathname;
  const url = new URL(`${u.origin}${pathname}${u.search}`);
  check(row.snm_path, url.host, method, url, row.expected_redirect);
  // The bare domain behaves the same as www.
  if (url.host === "www.soccer-near-me.com") check(`${row.snm_path} (apex)`, "soccer-near-me.com", method, url, row.expected_redirect);
  // HEAD is treated like GET.
  if (method === "GET" && url.host === "www.soccer-near-me.com") check(`${row.snm_path} (HEAD)`, url.host, "HEAD", url, row.expected_redirect);
}

// Never everything to the home page: every redirected SNM row must keep its own path unless the map says otherwise.
const homeOnly = rows.filter((r) => r.expected_redirect === "https://myguestplayers.com/" && !/^https:\/\/www\.soccer-near-me\.com\/(guest-play)?$/.test(r.example_snm_url));
for (const r of homeOnly) fails.push(`unexpected home-page redirect: ${r.example_snm_url}`);

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${rows.length} page-map rows, ${pass} checks passed, ${fails.length} failed`);
for (const f of fails) console.log("FAIL", f);
process.exit(fails.length ? 1 : 0);
