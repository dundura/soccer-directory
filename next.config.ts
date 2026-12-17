import type { NextConfig } from "next";

const MGP_HOST = "(?:www\\.)?myguestplayers\\.com";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/rankings/teams/[id]": ["./src/data/rankings/**/*"],
    "/api/rankings/national": ["./src/data/rankings/national/**/*"],
  },
  // myguestplayers.com: its MyGuestPlayers routes are rewritten into app/mgp/*, which has
  // its own metadata (title, canonical, favicon, OG) and no Soccer Near Me header/footer.
  // Every rule is gated on the host, so soccer-near-me.com requests never match.
  async rewrites() {
    const onMgp = [{ type: "host" as const, value: MGP_HOST }];
    return {
      beforeFiles: [
        { source: "/", has: onMgp, destination: "/mgp" },
        { source: "/guest-play", has: onMgp, destination: "/mgp/guest-play" },
        { source: "/guest-play/:path*", has: onMgp, destination: "/mgp/guest-play/:path*" },
        { source: "/players/:slug((?!highlights$)[^/]+)", has: onMgp, destination: "/mgp/players/:slug" },
        { source: "/contact/:type/:slug", has: onMgp, destination: "/mgp/contact/:type/:slug" },
        { source: "/dashboard", has: onMgp, destination: "/mgp/dashboard" },
        { source: "/quick-posts", has: onMgp, destination: "/mgp/quick-posts" },
        { source: "/quick-posts/:path*", has: onMgp, destination: "/mgp/quick-posts/:path*" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      { source: "/shop/:slug", destination: "/gear/:slug", permanent: true },
      { source: "/services/soccer-dad", destination: "/books-and-authors/soccer-dad", permanent: true },
      // Retired index pages (2026-12-16). Individual posts/profiles and the post form stay.
      { source: "/guest-play/posts", destination: "/guest-play", permanent: true },
      { source: "/players", destination: "/guest-play", permanent: true },
      // app/mgp is internal (the rewrite target for myguestplayers.com); never a public URL.
      { source: "/mgp", destination: "https://myguestplayers.com/", permanent: true },
      { source: "/mgp/:path*", destination: "https://myguestplayers.com/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
