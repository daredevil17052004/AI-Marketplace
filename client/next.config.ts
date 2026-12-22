import type { NextConfig } from "next";

let backendUrl =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "https://ai-marketplace-backend-1.onrender.com";

// Ensure destination is a valid URL starting with http:// or https:// even if redacted during build
if (!backendUrl.startsWith("http://") && !backendUrl.startsWith("https://")) {
  backendUrl = "https://ai-marketplace-backend-1.onrender.com";
}

// Strip trailing slash if present
backendUrl = backendUrl.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Cross-Origin-Opener-Policy",
            value: "unsafe-none",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/marketplace",
        destination: "/agents",
        permanent: true,
      },
      {
        source: "/marketplace/run/:agentId",
        destination: "/agents/:agentId",
        permanent: true,
      },
      {
        source: "/marketplace/jobs/:jobId",
        destination: "/jobs/:jobId",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
  reactCompiler: true,
};

export default nextConfig;
