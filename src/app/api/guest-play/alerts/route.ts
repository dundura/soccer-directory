import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { AGE_GROUPS, GENDERS, US_STATE_CODES, normalizeState } from "@/lib/guest-community";
import { ALERT_KINDS, createAlertSubscription, type AlertKind } from "@/lib/mgp-alerts";
import { MigrationPendingError } from "@/lib/mgp-engagement";

const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

// Area alert sign-up. Stored with confirm/unsubscribe tokens. No email is sent unless
// MGP_ALERTS_SEND=true (see lib/mgp-alerts.ts).
export async function POST(req: Request) {
  let raw: Record<string, unknown>;
  try { raw = await req.json(); } catch { return bad("Invalid request"); }
  if (raw.website) return NextResponse.json({ success: true }); // honeypot

  const email = typeof raw.email === "string" ? raw.email.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return bad("Please enter a valid email address.");
  const kind = raw.kind as AlertKind;
  if (!ALERT_KINDS.includes(kind)) return bad("Choose which listings you want.");
  const ageGroups = Array.isArray(raw.ageGroups) ? raw.ageGroups.filter((a): a is string => typeof a === "string") : [];
  if (ageGroups.some((a) => !AGE_GROUPS.includes(a)) || ageGroups.length > AGE_GROUPS.length) return bad("Choose age groups from the list.");
  const gender = typeof raw.gender === "string" && raw.gender ? raw.gender : null;
  if (gender && !GENDERS.includes(gender)) return bad("Choose a gender from the list.");
  const state = normalizeState(typeof raw.state === "string" ? raw.state : "");
  if (!US_STATE_CODES[state]) return bad("Choose your state.");
  const city = typeof raw.city === "string" ? raw.city.trim().slice(0, 80) : "";

  const session = await auth().catch(() => null);
  try {
    await createAlertSubscription({ email, userId: session?.user?.id || null, kind, ageGroups, gender, state, city: city || null });
  } catch (err) {
    if (err instanceof MigrationPendingError) return NextResponse.json({ error: "Alerts are not switched on yet. Please try again soon." }, { status: 503 });
    console.error("alert sign-up failed", err);
    return NextResponse.json({ error: "Could not save your sign-up." }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
