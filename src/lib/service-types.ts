// Services a soccer organization (club or team profile) can offer, and the directory page each one
// is also listed on (Neil 2026-12-19: the organization is the hub; it adds events and services).
// Safe on client and server.

export const SERVICE_TYPES = [
  "Private training", "Small group training", "Team training", "Goalkeeper training", "Speed & fitness",
  "College recruiting help", "Photo & video", "Video analysis", "Mental performance", "Nutrition", "Other",
] as const;

export type ServiceType = (typeof SERVICE_TYPES)[number];
export type ServiceDirectory = "trainers" | "college-recruiting" | "photo-video-services" | "services";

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

export const SERVICE_DIRECTORY_LABELS: Record<ServiceDirectory, string> = {
  trainers: "Coaches & trainers", "college-recruiting": "College recruiting",
  "photo-video-services": "Photo & video services", services: "Soccer products & services",
};

export function isServiceType(v: unknown): v is ServiceType {
  return typeof v === "string" && (SERVICE_TYPES as readonly string[]).includes(v);
}

export function serviceTypesFor(dir: ServiceDirectory): ServiceType[] {
  return SERVICE_TYPES.filter((t) => SERVICE_DIRECTORY[t] === dir);
}
