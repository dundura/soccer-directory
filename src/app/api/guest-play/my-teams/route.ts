// MyGuestPlayers team flow (Neil 2026-12-17): 1 Team, 2 Event, 3 My events.
// Small targeted updates, so a save never touches other columns of the listing.
import { NextResponse } from "next/server";
import { neon } from "@neondatabase/serverless";
import { auth } from "@/lib/auth";
import { createGuestListing, deleteListing, getUserByEmail } from "@/lib/db";
import { saveListingEvents, revalidateListing } from "@/lib/guest-events";
import { checkOptionalHttpUrl } from "@/lib/safe-url";

const sql = neon(process.env.DATABASE_URL!);
const s = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function me() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const user = session.user.email ? await getUserByEmail(session.user.email) : null;
  return { id: session.user.id, isAdmin: user?.role === "admin" };
}

async function ownTeam(teamId: string, u: { id: string; isAdmin: boolean }) {
  const r = await sql`SELECT id, slug, user_id FROM guest_opportunities WHERE id = ${teamId} LIMIT 1`;
  if (!r[0] || (!u.isAdmin && r[0].user_id !== u.id)) return null;
  return { id: String(r[0].id), slug: String(r[0].slug) };
}

const eventOut = (r: Record<string, unknown>) => {
  const day = (v: unknown) => (v ? (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10) : "");
  return {
    id: String(r.id), name: String(r.event_name || ""), startDate: day(r.start_date), endDate: day(r.end_date),
    ageGroups: String(r.age_groups || "").split(",").map((a) => a.trim()).filter(Boolean),
    gender: String(r.gender || ""), city: String(r.city || ""), state: String(r.state || ""),
    positions: String(r.positions_needed || ""), originalPostUrl: String(r.original_post_url || ""),
    status: r.status === "filled" ? "filled" : "open", tryout: r.is_tryout === true,
    description: String(r.description || ""), imageUrl: String(r.image_url || ""), videoUrl: String(r.video_url || ""),
  };
};

export async function GET() {
  const u = await me();
  if (!u) return bad("Not signed in", 401);
  const teams = await sql`SELECT id, slug, team_name, city, state, contact_email, logo, team_photo FROM guest_opportunities WHERE user_id = ${u.id} ORDER BY created_at DESC`;
  const ids = teams.map((t) => String(t.id));
  const evs = ids.length ? await sql`SELECT * FROM guest_opportunity_events WHERE opportunity_id = ANY(${ids}) ORDER BY sort_order ASC` : [];
  return NextResponse.json(teams.map((t) => ({
    id: String(t.id), slug: String(t.slug), teamName: String(t.team_name || ""), city: String(t.city || ""), state: String(t.state || ""),
    contactEmail: String(t.contact_email || ""), logo: String(t.logo || ""), teamPhoto: String(t.team_photo || ""),
    events: evs.filter((e) => String(e.opportunity_id) === String(t.id)).map(eventOut),
  })));
}

export async function POST(req: Request) {
  const u = await me();
  if (!u) return bad("Not signed in", 401);
  const raw = await req.json().catch(() => ({}));
  const action = String(raw.action || "");
  const team = {
    teamName: s(raw.teamName, 100), city: s(raw.city, 80), state: s(raw.state, 40),
    contactEmail: s(raw.contactEmail, 200), logo: s(raw.logo, 500), teamPhoto: s(raw.teamPhoto, 500),
  };
  const teamErr = () => (!team.teamName ? "Add the team name." : !team.state ? "Pick the location." : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(team.contactEmail) ? "Add a contact email." : "");

  try {
    if (action === "createTeam") {
      const e = teamErr(); if (e) return bad(e);
      const slug = await createGuestListing({ ...team, country: team.state === "Abroad" ? "" : "United States", level: "", ageGroup: "", gender: "", dates: "", tournament: "", positionsNeeded: "", description: "" }, u.id);
      const r = await sql`SELECT id FROM guest_opportunities WHERE slug = ${slug} AND user_id = ${u.id} LIMIT 1`;
      return NextResponse.json({ id: r[0] ? String(r[0].id) : "", slug });
    }
    const t = await ownTeam(s(raw.teamId, 60), u);
    if (!t) return bad("Team not found", 404);

    if (action === "updateTeam") {
      const e = teamErr(); if (e) return bad(e);
      await sql`UPDATE guest_opportunities SET team_name = ${team.teamName}, city = ${team.city}, state = ${team.state}, contact_email = ${team.contactEmail}, logo = ${team.logo || null}, team_photo = ${team.teamPhoto || null}, updated_at = NOW() WHERE id = ${t.id}`;
    } else if (action === "deleteTeam") {
      await deleteListing("guest", t.id, u.id, u.isAdmin);
    } else if (action === "saveEvent" || action === "deleteEvent") {
      const rows = await sql`SELECT * FROM guest_opportunity_events WHERE opportunity_id = ${t.id} ORDER BY sort_order ASC`;
      const list = rows.map(eventOut);
      const ev = raw.event || {};
      const eventId = s(action === "deleteEvent" ? raw.eventId : ev.id, 60);
      if (action === "deleteEvent") {
        await sql`DELETE FROM guest_opportunity_events WHERE id = ${eventId} AND opportunity_id = ${t.id}`;
      } else {
        if (!s(ev.name)) return bad("Add the event name.");
        if (!checkOptionalHttpUrl(ev.originalPostUrl).ok || !checkOptionalHttpUrl(ev.videoUrl).ok) return bad("Links must start with https://");
        const at = eventId ? list.findIndex((x) => x.id === eventId) : -1;
        const next = at >= 0 ? list.map((x, i) => (i === at ? { ...x, ...ev, id: eventId } : x)) : [...list, { ...ev, id: "", status: "open" }];
        const { events } = await saveListingEvents(t.id, next, {});
        const saved = events[at >= 0 ? at : events.length - 1];
        await sql`UPDATE guest_opportunity_events SET description = ${s(ev.description, 2000) || null}, image_url = ${s(ev.imageUrl, 500) || null}, video_url = ${s(ev.videoUrl, 500) || null} WHERE id = ${saved.id} AND opportunity_id = ${t.id}`;
      }
    } else {
      return bad("Unknown action");
    }
    revalidateListing(t.slug);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("my-teams failed:", err);
    return bad(err instanceof Error && /^Event \d+: /.test(err.message) ? err.message.replace(/^Event \d+: /, "") : "Something went wrong. Please try again.", 500);
  }
}
