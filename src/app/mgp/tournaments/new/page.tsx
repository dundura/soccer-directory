// myguestplayers.com/tournaments/new: tournament directors add an event (Neil 2026-12-22).
import { TournamentForm } from "@/components/mgp/tournament-form";

export const metadata = { title: { absolute: "Add a tournament | MyGuestPlayers" }, robots: { index: false, follow: false } };

export default function MgpNewTournamentPage() {
  return <TournamentForm />;
}
