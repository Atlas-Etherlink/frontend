import type { NextConfig } from "next";

const atlasApiUrl = process.env.ATLAS_API_URL ?? "http://127.0.0.1:8001";

const nextConfig: NextConfig = {
  async rewrites() {
    return [{ source: "/api/atlas/:path*", destination: `${atlasApiUrl}/:path*` }];
  },
};

export default nextConfig;
