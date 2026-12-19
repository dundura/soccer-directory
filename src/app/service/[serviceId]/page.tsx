import type { Metadata } from "next";
import { OfferPage, offerMetadata } from "@/components/snm/offers/offer-page";

export const revalidate = 3600;
type Props = { params: Promise<{ serviceId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return offerMetadata("service", (await params).serviceId);
}

export default async function ServicePage({ params }: Props) {
  return <OfferPage kind="service" serviceId={(await params).serviceId} />;
}
