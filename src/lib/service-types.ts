// What a soccer organization (club or team profile, "the hub") offers besides events:
// services and products. Each type is also listed on one directory page (Neil 2026-12-19).
// Safe on client and server. Type names are unique across both kinds.

export type OfferKind = "service" | "product";

export const SERVICE_TYPES = [
  "Private training", "Small group training", "Team training", "Goalkeeper training", "Speed & fitness",
  "College recruiting help", "Photo & video", "Video analysis", "Mental performance", "Nutrition", "Other",
] as const;

export const PRODUCT_TYPES = [
  "Book", "Ebook", "Training app", "Training video or course", "Gear & equipment", "Apparel", "Other product",
] as const;

export type ServiceType = (typeof SERVICE_TYPES)[number];
export type ProductType = (typeof PRODUCT_TYPES)[number];
export type ServiceDirectory = "trainers" | "college-recruiting" | "photo-video-services" | "services";
export type ProductDirectory = "books-and-authors" | "ebooks" | "training-apps" | "shop";
export type OfferDirectory = ServiceDirectory | ProductDirectory;

export const SERVICE_DIRECTORY: Record<ServiceType, ServiceDirectory> = {
  "Private training": "trainers",
  "Small group training": "trainers",
  "Team training": "trainers",
  "Goalkeeper training": "trainers",
  "Speed & fitness": "trainers",
  "College recruiting help": "college-recruiting",
  "Photo & video": "photo-video-services",
  "Video analysis": "services",
  "Mental performance": "services",
  Nutrition: "services",
  Other: "services",
};

export const PRODUCT_DIRECTORY: Record<ProductType, ProductDirectory> = {
  Book: "books-and-authors",
  Ebook: "ebooks",
  "Training app": "training-apps",
  "Training video or course": "training-apps",
  "Gear & equipment": "shop",
  Apparel: "shop",
  "Other product": "shop",
};

export const OFFER_DIRECTORY: Record<string, OfferDirectory> = { ...SERVICE_DIRECTORY, ...PRODUCT_DIRECTORY };

export const SERVICE_DIRECTORY_LABELS: Record<OfferDirectory, string> = {
  trainers: "Coaches & trainers", "college-recruiting": "College recruiting",
  "photo-video-services": "Photo & video services", services: "Soccer products & services",
  "books-and-authors": "Books & authors", ebooks: "Ebooks", "training-apps": "Training apps", shop: "Shop",
};

export function isServiceType(v: unknown): v is ServiceType {
  return typeof v === "string" && (SERVICE_TYPES as readonly string[]).includes(v);
}
export function isProductType(v: unknown): v is ProductType {
  return typeof v === "string" && (PRODUCT_TYPES as readonly string[]).includes(v);
}
export function isOfferType(kind: OfferKind, v: unknown): boolean {
  return kind === "product" ? isProductType(v) : isServiceType(v);
}

/** The types listed on a directory page (services and products). */
export function serviceTypesFor(dir: OfferDirectory): string[] {
  return Object.keys(OFFER_DIRECTORY).filter((t) => OFFER_DIRECTORY[t] === dir);
}

/** Wording that differs between services and products. */
export const OFFER_WORDS: Record<OfferKind, { one: string; title: string; path: string; section: string; buy: string; where: string }> = {
  service: { one: "service", title: "Service", path: "service", section: "Services", buy: "Book now", where: "Where" },
  product: { one: "product", title: "Product", path: "product", section: "Products", buy: "Buy now", where: "Available" },
};
