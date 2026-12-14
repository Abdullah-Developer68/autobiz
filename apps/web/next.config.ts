import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: [
    "@autobiz/api-client",
    "@autobiz/schemas",
    "@autobiz/stores",
    "@autobiz/types",
  ],
};

export default nextConfig;
