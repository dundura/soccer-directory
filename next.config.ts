import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/rankings/teams/[id]": ["./src/data/rankings/**/*"],
    "/api/rankings/national": ["./src/data/rankings/national/**/*"],
  },
  // myguestplayers.com: serve the guest-play community board at the domain root.
  // The `has: host` condition means soccer-near-me.com requests never match.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: [{ type: "host", value: "(?:www\\.)?myguestplayers\\.com" }], destination: "/guest-play" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      { source: "/shop/:slug", destination: "/gear/:slug", permanent: true },
      { source: "/services/soccer-dad", destination: "/books-and-authors/soccer-dad", permanent: true },
    ];
  },
};

export default nextConfig;
