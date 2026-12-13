import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  reactStrictMode: true,
  productionBrowserSourceMaps: false,
  basePath: process.env.SITE_BASE_PATH || "",
  // Inlined into both server and client bundles so lib/paths.ts can prefix
  // hand-written links in the same build that gets the basePath.
  env: { NEXT_PUBLIC_BASE_PATH: process.env.SITE_BASE_PATH || "" },
  turbopack: { root: process.cwd() },
  experimental: { globalNotFound: true },
};

export default nextConfig;
