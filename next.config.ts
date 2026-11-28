import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.mechanichead.com" }],
        destination: "https://mechanichead.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
