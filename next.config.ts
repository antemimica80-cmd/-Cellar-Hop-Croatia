import type { NextConfig } from "next";

// GitHub Pages preview: `PAGES_BASE_PATH=/-Cellar-Hop-Croatia npm run build` with the
// server-only parts removed by scripts/prepare-pages.mjs. Normal builds ignore this.
const pagesBasePath = process.env.PAGES_BASE_PATH;

// Cache Components is intentionally off in phase 0: almost every page here
// reads the Supabase session cookie. Revisit once the public catalog exists.
const nextConfig: NextConfig = {
  // Plain <a> links built outside next/link (map popups) need the base path too.
  env: { NEXT_PUBLIC_BASE_PATH: pagesBasePath ?? "" },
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
    unoptimized: Boolean(pagesBasePath),
  },
  ...(pagesBasePath && {
    output: "export",
    basePath: pagesBasePath,
    trailingSlash: true,
  }),
};

export default nextConfig;
