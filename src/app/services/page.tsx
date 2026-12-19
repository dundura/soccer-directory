import { pageMeta } from "@/lib/og";
import { Suspense } from "react";
import { getServices } from "@/lib/db";
import { ServiceFilters } from "./filters";
import type { Metadata } from "next";
import { getDirectoryServiceItems } from "@/lib/directory-events";

export const revalidate = 3600;

export const metadata = pageMeta("/services", "Products & Services | Soccer Near Me", "Discover soccer products, services, and tools from trusted providers. Training equipment, apparel, recruiting services, and more.");

export default async function ServicesPage() {
  const services = await getServices();
  const extra = await getDirectoryServiceItems("services");
  return <Suspense><ServiceFilters services={services} extra={extra} /></Suspense>;
}
