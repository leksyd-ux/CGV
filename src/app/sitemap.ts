import type { MetadataRoute } from "next";
import { PRODUCTION_URL } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    {
      url: `${PRODUCTION_URL}/`,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${PRODUCTION_URL}/sign-in`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];
}
