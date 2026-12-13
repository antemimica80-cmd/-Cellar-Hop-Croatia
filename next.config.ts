import type { NextConfig } from "next";

// Cache Components is intentionally off in phase 0: almost every page here
// reads the Supabase session cookie. Revisit once the public catalog exists.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
};

export default nextConfig;
