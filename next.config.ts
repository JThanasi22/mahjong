import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import withSerwistInit from "@serwist/next";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  turbopack: {},
  experimental: {
    optimizePackageImports: ["@clerk/nextjs", "next-intl"],
  },
  async rewrites() {
    return [
      {
        source: "/:locale/manifest.json",
        destination: "/manifest.json",
      },
    ];
  },
};

export default withSerwist(withNextIntl(nextConfig));
