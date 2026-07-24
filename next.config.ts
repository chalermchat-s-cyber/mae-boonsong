import type { NextConfig } from "next";
import { version as PKG_VERSION } from "./package.json";

// vX.Y.Z tag injected by scripts/deploy.sh at build time; package.json version
// is the local-dev fallback (upliftcontrolversion contract).
const APP_VERSION = process.env.NEXT_PUBLIC_APP_VERSION || PKG_VERSION;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: APP_VERSION,
  },
  // Defence-in-depth for user uploads: bytes are magic-sniffed at upload time
  // (media-storage.ts), and anything under /uploads additionally can never
  // execute script or be MIME-sniffed into something active.
  async headers() {
    return [
      {
        source: "/uploads/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; img-src 'self'; style-src 'none'; script-src 'none'",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
