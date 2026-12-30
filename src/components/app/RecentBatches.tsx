"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/components/api";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface BatchRow {
  id: string;
  batch_code: string;
  product_name: string;
  status: string;
  created_at: string;
}

export function RecentBatches() {
  const [rows, setRows] = useState<BatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api<BatchRow[]>("/api/batches")
      .then(setRows)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Daftar batch tidak dapat dimuat."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="panel" aria-labelledby="recent-batches-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="recent-batches-heading" className="text-xl font-bold text-brand">Batch terbaru</h2>
          <p className="mt-1 text-sm text-slate-600">Hanya batch milik organisasi aktif yang ditampilkan.</p>
        </div>
        <Link href="/scan" className="btn-alt">Buat audit</Link>
      </div>
      {loading && <p className="mt-4 text-sm" role="status">Memuat batch...</p>}
      {error && <p className="mt-4 rounded bg-red-50 p-3 text-sm text-crit" role="alert">{error}</p>}
      {!loading && !error && rows.length === 0 && <p className="mt-4 rounded-md bg-slate-50 p-4 text-sm text-slate-700">Belum ada batch. Mulai audit pertama Anda dari halaman pra-audit.</p>}
      {rows.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-200">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <Link href={`/audit/${row.id}`} className="font-semibold text-brand underline">{row.product_name || "Produk tanpa nama"}</Link>
                <p className="mt-1 font-mono text-xs text-slate-600">{row.batch_code} · {new Date(row.created_at).toLocaleDateString("id-ID")}</p>
              </div>
              <StatusBadge status={row.status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
