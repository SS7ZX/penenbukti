"use client";

import { useEffect } from "react";
import { ErrorRecovery } from "@/components/errors/ErrorRecovery";

export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("PanenBukti route render failed", error.digest ?? "no reference");
  }, [error.digest]);

  return (
    <ErrorRecovery
      status="500"
      title="Ada gangguan sementara"
      description="Halaman ini belum dapat dimuat. Coba sekali lagi atau kembali ke beranda. Jika terus terjadi, hubungi pengelola dan sampaikan kode bantuan."
      onRetry={retry}
      reference={error.digest}
    />
  );
}
