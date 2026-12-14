import nextConfig from "@autobiz/config/eslint/nextjs";

const config = [
  ...nextConfig,
  {
    ignores: ["public/mockServiceWorker.js"],
  },
];

export default config;
