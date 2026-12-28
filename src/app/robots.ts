import type { MetadataRoute } from "next";
import { getPublicSiteOrigin } from "@/lib/config/site-origin";

export default function robots(): MetadataRoute.Robots {
  const siteOrigin = getPublicSiteOrigin();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/verify/"],
      disallow: [
        "/api/",
        "/admin",
        "/dashboard",
        "/orders",
        "/team",
        "/settings",
        "/scan",
        "/audit/",
      ],
    },
    ...(siteOrigin ? { sitemap: `${siteOrigin}/sitemap.xml` } : {}),
  };
}
