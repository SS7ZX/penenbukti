import type { Metadata } from "next";
import { getPublicSiteOrigin } from "@/lib/config/site-origin";

export function createMarketingMetadata(path: string, title: string, description: string): Metadata {
  const siteOrigin = getPublicSiteOrigin();
  return {
    title,
    description,
    openGraph: { title, description, type: "website", locale: "id_ID" },
    ...(siteOrigin ? { alternates: { canonical: path } } : {}),
    robots: { index: true, follow: true },
  };
}
