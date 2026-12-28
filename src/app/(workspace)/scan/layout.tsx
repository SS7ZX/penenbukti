import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Mulai Pemeriksaan | PanenBukti",
  description: "Coba skenario fiktif atau unggah dokumen batch untuk memulai pemeriksaan PanenBukti.",
};

export default function ScanLayout({ children }: { children: ReactNode }) {
  return children;
}
