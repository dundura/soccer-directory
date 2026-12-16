// Contact form on myguestplayers.com (e.g. Contact parent/guardian), in the MyGuestPlayers frame.
import { MgpPage } from "@/components/mgp/mgp-ui";
import ContactPage from "../../../../contact/[type]/[slug]/page";

export const metadata = { title: { absolute: "Contact | MyGuestPlayers" }, robots: { index: false, follow: false } };

export default function MgpContactPage() {
  return <MgpPage><ContactPage /></MgpPage>;
}
