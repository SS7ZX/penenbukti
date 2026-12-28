import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { getPublicSiteOrigin } from "@/lib/config/site-origin";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const siteOrigin = getPublicSiteOrigin();
export const metadata: Metadata = {
  ...(siteOrigin ? { metadataBase: new URL(siteOrigin) } : {}),
  title: { default: "PanenBukti", template: "%s" },
  description: "Pra-audit internal dokumen batch untuk produsen pangan. AI membantu membaca, aturan membantu memeriksa, manusia mengambil keputusan.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="id" className={`${sans.variable} ${mono.variable}`}><body className="font-sans">{children}</body></html>;
}
