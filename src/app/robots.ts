import type { MetadataRoute } from "next";
const SITE = "https://petto.uplifttech.dev";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
