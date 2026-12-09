import type { NextConfig } from "next";

function resolveBackendUrl(): string {
  const raw = (process.env.BACKEND_URL || "http://127.0.0.1:8000").trim().replace(/\/+$/, "");
  if (!raw) return "http://127.0.0.1:8000";
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

const backendBaseUrl = resolveBackendUrl();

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
