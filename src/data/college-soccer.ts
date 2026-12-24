// College soccer deep dive (5 MyGuestPlayers posts, 2026-27). Neil's ChatGPT art lives on S3/CloudFront at
// soccer-directory/blog/<slug>/: the 1600x900 header is the DB cover_image, the 1200x630 "-social.jpg" is the share card.
const CDN = "https://d2vm0l3c6tu9qp.cloudfront.net/soccer-directory/blog";

const COLLEGE_ART: Record<string, string> = {
  "college-soccer-guide-2026-27": "college-soccer-guide",
  "college-soccer-recruiting-timeline-2026-27": "recruiting-timeline",
  "d1-vs-d2-vs-d3-vs-naia-vs-juco-soccer-2026-27": "college-levels",
  "how-to-email-college-soccer-coaches-2026-27": "email-coaches",
  "ncaa-d1-soccer-programs-list-2026-27": "d1-programs-list",
};

export function collegeHeader(slug: string): string | null {
  const art = COLLEGE_ART[slug];
  return art ? `${CDN}/${slug}/${art}.jpg` : null;
}

export function collegeSocialImage(slug: string): { url: string; width: number; height: number } | null {
  const art = COLLEGE_ART[slug];
  return art ? { url: `${CDN}/${slug}/${art}-social.jpg`, width: 1200, height: 630 } : null;
}
