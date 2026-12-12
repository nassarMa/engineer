import type { NextConfig } from "next";

// Static export: the whole store is plain files, so any static host works
// (Vercel, Netlify, GitHub Pages). No server, no database.
// NEXT_PUBLIC_PREVIEW=1 builds the single-page preview (scripts/preview.mjs),
// whose asset paths are relative so it opens from any folder.
const preview = process.env.NEXT_PUBLIC_PREVIEW === "1";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  reactStrictMode: true,
  poweredByHeader: false,
  ...(preview ? { assetPrefix: ".", distDir: ".next-preview" } : {}),
};

export default nextConfig;
