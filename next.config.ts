import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false, // keeps the "N" badge out of locally recorded demo video; errors still show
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
