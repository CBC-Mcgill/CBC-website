import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: { root: process.cwd() },
  images: {
    localPatterns: [{ pathname: "/assets/**" }, { pathname: "/hackathon-3d/assets/**" }],
  },
  async redirects() {
    return [{ source: "/hackathon26", destination: "/hackathon/2026", permanent: true }];
  },
  async rewrites() {
    return [{ source: '/sponsors', destination: '/sponsors.html' }];
  },
};

export default nextConfig;
