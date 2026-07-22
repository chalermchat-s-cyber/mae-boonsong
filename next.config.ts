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
};

export default nextConfig;
