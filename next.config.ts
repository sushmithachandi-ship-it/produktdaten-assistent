import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // unpdf loads pdf.js at runtime; keep it out of the server bundle
  serverExternalPackages: ["unpdf"],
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
