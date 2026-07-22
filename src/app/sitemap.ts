import type { MetadataRoute } from "next";
const SITE = "https://petto.uplifttech.dev";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE}/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
      alternates: { languages: { "th-TH": `${SITE}/`, "en-US": `${SITE}/` } },
    },
  ];
}
