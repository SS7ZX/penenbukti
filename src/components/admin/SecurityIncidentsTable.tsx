"use client";

import { useEffect, useState } from "react";
import { api } from "@/components/api";

interface Incident {
  id: string;
  org_id: string | null;
  actor_role: string;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata_sanitized: Record<string, unknown>;
  created_at: string;
}

const ACTIONS = [
  ["", "Semua peristiwa"],
  ["PROMPT_INJECTION_QUARANTINED", "Instruksi mencurigakan dikarantina"],
  ["INJECTION_ACKNOWLEDGED", "Peringatan keamanan ditinjau"],
  ["APPROVAL_BLOCKED_SOD", "Persetujuan diblokir SoD"],
  ["SELF_APPROVED_BY_OWNER", "Persetujuan mandiri pemilik"],
  ["BATCH_APPROVED", "Batch disetujui"],
  ["AUTH_LOGIN", "Login"],
  ["AUTH_REGISTER", "Registrasi"],
] as const;

export function SecurityIncidentsTable() {
  const [rows, setRows] = useState<Incident[]>([]);
  const [action, setAction] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const query = action ? `?action=${encodeURIComponent(action)}&limit=100` : "?limit=100";
    api<Incident[]>(`/api/admin/incidents${query}`)
      .then((data) => { if (!cancelled) setRows(data); })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "Riwayat keamanan tidak dapat dimuat."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [action]);

  return (
    <section className="panel" aria-labelledby="incident-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="incident-heading" className="text-xl font-bold text-brand">Audit keamanan</h2>
          <p className="mt-1 text-sm text-slate-600">Metadata disanitasi; tidak menampilkan isi dokumen atau rahasia.</p>
        </div>
        <label className="text-sm font-semibold">
          Filter peristiwa
          <select className="field mt-1" value={action} onChange={(event) => { setAction(event.target.value); setLoading(true); setError(""); }}>
            {ACTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="mt-3 rounded bg-red-50 p-3 text-sm text-crit" role="alert">{error}</p>}
      {loading && <p className="mt-4 text-sm" role="status">Memuat peristiwa...</p>}
      {!loading && !error && rows.length === 0 && <p className="mt-4 text-sm">Belum ada peristiwa yang cocok.</p>}
      {rows.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-200">
          {rows.map((row) => (
            <li key={row.id} className="py-3">
              <div className="flex flex-wrap justify-between gap-2">
                <p className="font-semibold text-brand">{ACTIONS.find(([value]) => value === row.action)?.[1] ?? row.action}</p>
                <time className="text-xs text-slate-600" dateTime={row.created_at}>{new Date(row.created_at).toLocaleString("id-ID")}</time>
              </div>
              <p className="mt-1 text-xs text-slate-600">{row.actor_role} · {row.target_type}{row.target_id ? ` · ${row.target_id}` : ""}{row.org_id ? ` · tenant ${row.org_id}` : ""}</p>
              {Object.keys(row.metadata_sanitized ?? {}).length > 0 && (
                <pre className="mt-2 overflow-x-auto rounded bg-slate-50 p-2 text-xs">{JSON.stringify(row.metadata_sanitized, null, 2)}</pre>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}