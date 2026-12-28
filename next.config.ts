import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export for Cloudflare Pages. Response headers live in public/_headers.
  output: "export",
  // Allow the Tailscale address used to view the local dev server.
  allowedDevOrigins: ["100.117.187.81"],
  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
    useOffline: true,
  },
};

export default nextConfig;
