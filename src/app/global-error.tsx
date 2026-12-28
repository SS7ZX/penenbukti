"use client";

import { useEffect } from "react";
import { ErrorRecovery } from "@/components/errors/ErrorRecovery";
import "./globals.css";

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("PanenBukti root render failed", error.digest ?? "no reference");
  }, [error.digest]);

  return (
    <html lang="id">
      <head><title>Gangguan sementara | PanenBukti</title></head>
      <body className="font-sans">
        <ErrorRecovery
          status="500"
          title="PanenBukti sedang mengalami gangguan"
          description="Halaman belum dapat dimuat. Coba muat ulang. Jika masalah berlanjut, hubungi pengelola dengan kode bantuan ini."
          onRetry={retry}
          reference={error.digest}
        />
      </body>
    </html>
  );
}
