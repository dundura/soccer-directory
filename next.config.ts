import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/rankings/teams/[id]": ["./src/data/rankings/**/*"],
    "/api/rankings/national": ["./src/data/rankings/national/**/*"],
  },
  async redirects() {
    return [
      { source: "/shop/:slug", destination: "/gear/:slug", permanent: true },
      { source: "/services/soccer-dad", destination: "/books-and-authors/soccer-dad", permanent: true },
    ];
  },
};

export default nextConfig;
