import type { NextConfig } from "next";

if (process.env.VERCEL === "1" && !process.env.API_ORIGIN) {
  throw new Error("Set API_ORIGIN to the Express project's deployment URL.");
}

const apiOrigin = new URL(process.env.API_ORIGIN || "http://localhost:5000");
if (process.env.VERCEL === "1" && apiOrigin.protocol !== "https:") {
  throw new Error("API_ORIGIN must use HTTPS on Vercel.");
}

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiOrigin.origin}/api/:path*` }];
  },
};

export default nextConfig;
