import type { MetadataRoute } from "next";
import { getPublicSiteOrigin } from "@/lib/config/site-origin";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteOrigin = getPublicSiteOrigin();
  if (!siteOrigin) return [];

  const paths = ["/", "/alur", "/dokumen", "/pemeriksaan", "/hasil", "/paspor", "/faq"] as const;
  return paths.map((path) => ({
    url: `${siteOrigin}${path}`,
    changeFrequency: "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
