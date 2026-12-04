import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // unpdf loads pdf.js at runtime; keep it out of the server bundle
  serverExternalPackages: ["unpdf"],
  // older addresses: these screens were merged into the start page
  async redirects() {
    return [
      { source: "/datenblaetter", destination: "/", permanent: false },
      { source: "/produkte", destination: "/?tab=freigegeben", permanent: false },
      { source: "/einstellungen", destination: "/", permanent: false },
    ];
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
