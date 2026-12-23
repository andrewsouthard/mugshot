import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export for Cloudflare Pages. Response headers live in public/_headers.
  output: "export",
  experimental: {
    agentFeedback: true,
    useOffline: true,
  },
};

export default nextConfig;
