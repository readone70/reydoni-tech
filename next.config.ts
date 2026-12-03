import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Only validate instant navigations where a segment opts in explicitly.
    instantInsights: { validationLevel: "manual-warning" },
    // Allow product image uploads (max 4MB) through Server Actions.
    // Vercel caps function request bodies at 4.5MB.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
