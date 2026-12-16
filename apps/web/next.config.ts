import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // NEXT_DIST_DIR lets a second dev server (scripts/ui-shot.mjs) run beside the main one
  distDir: process.env.NEXT_DIST_DIR || ".next",
  transpilePackages: [
    "@autobiz/api-client",
    "@autobiz/schemas",
    "@autobiz/stores",
    "@autobiz/types",
  ],
};

export default nextConfig;
