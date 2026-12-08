import type { NextConfig } from "next";

const backendBaseUrl = process.env.BACKEND_URL || "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/py/:path*",
        destination: `${backendBaseUrl}/api/py/:path*`,
      },
    ];
  },
};

export default nextConfig;
