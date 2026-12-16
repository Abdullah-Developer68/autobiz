import nextConfig from "@autobiz/config/eslint/nextjs";

const config = [
  ...nextConfig,
  {
    ignores: ["public/mockServiceWorker.js", ".next-*/**"],
  },
];

export default config;
