import type { Metadata } from "next";
import { OfferPage, offerMetadata } from "@/components/snm/offers/offer-page";

export const revalidate = 3600;
type Props = { params: Promise<{ productId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return offerMetadata("product", (await params).productId);
}

export default async function ProductPage({ params }: Props) {
  return <OfferPage kind="product" serviceId={(await params).productId} />;
}
