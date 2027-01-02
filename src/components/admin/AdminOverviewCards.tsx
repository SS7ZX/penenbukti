"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/api";

interface Overview {
  tenants: number;
  active_tenants: number;
  suspended_tenants: number;
  batches: number;
  published_passports: number;
  quarantined_injections: number;
  paid_sample_orders: number;
  checks?: { gemini: { configured: boolean; status: string; model: string | null } };
  integrations: Record<string, boolean>;
}

const METRICS: Array<[keyof Omit<Overview, "integrations">, string]> = [
  ["tenants", "Total organisasi"],
  ["active_tenants", "Organisasi aktif"],
  ["suspended_tenants", "Organisasi ditangguhkan"],
  ["batches", "Batch tenant"],
  ["published_passports", "Paspor diterbitkan"],
  ["quarantined_injections", "Instruksi dikarantina"],
  ["paid_sample_orders", "Pesanan dibayar"],
];

export function AdminOverviewCards() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Overview>("/api/admin/overview").then(setData)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Ringkasan platform tidak dapat dimuat."));
  }, []);

  return (
    <section aria-labelledby="overview-heading">
      <h2 id="overview-heading" className="text-xl font-bold text-brand">Ringkasan platform</h2>
      {error && <p className="mt-3 rounded bg-red-50 p-3 text-sm text-crit" role="alert">{error}</p>}
      {!data && !error && <p className="mt-3 text-sm" role="status">Memuat metrik...</p>}
      {data && (
        <>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {METRICS.map(([key, label]) => (
              <div key={key} className="panel">
                <dt className="text-sm font-semibold text-slate-600">{label}</dt>
                <dd className="mt-1 text-3xl font-extrabold tabular-nums text-brand">{data[key].toLocaleString("id-ID")}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-2" aria-label="Status integrasi">
            {Object.entries(data.integrations).map(([name, ready]) => (
              <span key={name} className={`rounded-full px-3 py-1 text-xs font-semibold ${ready ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-700"}`}>
                {name}: {ready ? "terhubung" : "belum dikonfigurasi"}
              </span>
            ))}
            {data.checks?.gemini && (
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${data.checks.gemini.status === "ok" ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"}`}>
                gemini: {data.checks.gemini.status === "ok" ? "terhubung" : `gagal (${data.checks.gemini.status})`}
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}