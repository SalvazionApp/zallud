import path from "path";
import type { NextConfig } from "next";
import { SECURITY_HEADERS } from "./lib/security-headers";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: path.join(__dirname),
  async headers() {
    return [{ source: "/(.*)", headers: SECURITY_HEADERS }];
  },
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "host", value: "zallud.com" }],
        destination: "https://www.zallud.com",
        permanent: true,
      },
      {
        source: "/:path+",
        has: [{ type: "host", value: "zallud.com" }],
        destination: "https://www.zallud.com/:path+",
        permanent: true,
      },
      { source: "/planes", destination: "/plans", permanent: true },
      { source: "/terminos", destination: "/terms", permanent: true },
      { source: "/privacidad", destination: "/privacy", permanent: true },
      { source: "/cuenta", destination: "/account", permanent: true },
    ];
  },
};

export default nextConfig;
