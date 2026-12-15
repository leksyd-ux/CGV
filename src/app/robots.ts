import type { MetadataRoute } from "next";
import { PRODUCTION_URL, SITE_DISALLOW_PATHS } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [...SITE_DISALLOW_PATHS],
    },
    sitemap: `${PRODUCTION_URL}/sitemap.xml`,
    host: PRODUCTION_URL,
  };
}
