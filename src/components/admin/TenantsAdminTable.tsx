"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/components/api";

interface Tenant {
  id: string;
  name: string;
  slug: string;
  business_category: string;
  plan_tier: "FREE" | "PRO" | "COOPERATIVE";
  monthly_batch_quota: number;
  status: "ACTIVE" | "SUSPENDED";
  is_demo: boolean;
  active_member_count: number;
  monthly_batch_usage: number;
}

export function TenantsAdminTable({ readOnly }: { readOnly: boolean }) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTenants(await api<Tenant[]>("/api/admin/tenants"));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Daftar organisasi tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    api<Tenant[]>("/api/admin/tenants")
      .then((data) => { if (!cancelled) setTenants(data); })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "Daftar organisasi tidak dapat dimuat."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function updateTenant(tenant: Tenant, patch: Partial<Pick<Tenant, "status" | "plan_tier" | "monthly_batch_quota">>) {
    setSavingId(tenant.id);
    setError("");
    setNotice("");
    try {
      await api(`/api/admin/tenants/${tenant.id}`, patch, "PATCH");
      setNotice(`Perubahan untuk ${tenant.name} tersimpan.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Perubahan tidak dapat disimpan.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="panel" aria-labelledby="tenant-heading">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="tenant-heading" className="text-xl font-bold text-brand">Organisasi tenant</h2>
          <p className="mt-1 text-sm text-slate-600">Metrik terbatas pada agregat; dokumen mentah tenant tidak ditampilkan.</p>
        </div>
        {readOnly && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">Mode admin demo: hanya-baca</span>}
      </div>
      {error && <p className="mt-3 rounded bg-red-50 p-3 text-sm text-crit" role="alert">{error}</p>}
      {notice && <p className="mt-3 rounded bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{notice}</p>}
      {loading && <p className="mt-4 text-sm" role="status">Memuat organisasi...</p>}
      {!loading && !error && tenants.length === 0 && <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">Belum ada organisasi.</p>}
      {tenants.length > 0 && (
        <div className="mt-4 space-y-3">
          {tenants.map((tenant) => (
            <article key={tenant.id} className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold text-brand">{tenant.name}{tenant.is_demo && <span className="ml-2 rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">demo</span>}</h3>
                  <p className="text-xs text-slate-600">{tenant.slug} · {tenant.business_category}</p>
                  <p className="mt-1 text-sm">{tenant.active_member_count} anggota · {tenant.monthly_batch_usage}/{tenant.monthly_batch_quota} batch bulan ini</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="text-xs font-semibold">
                    Status
                    <select className="field mt-1" value={tenant.status} disabled={readOnly || savingId === tenant.id} onChange={(event) => void updateTenant(tenant, { status: event.target.value as Tenant["status"] })}>
                      <option value="ACTIVE">Aktif</option>
                      <option value="SUSPENDED">Ditangguhkan</option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold">
                    Paket
                    <select className="field mt-1" value={tenant.plan_tier} disabled={readOnly || savingId === tenant.id} onChange={(event) => void updateTenant(tenant, { plan_tier: event.target.value as Tenant["plan_tier"] })}>
                      <option value="FREE">FREE</option>
                      <option value="PRO">PRO</option>
                      <option value="COOPERATIVE">COOPERATIVE</option>
                    </select>
                  </label>
                  <label className="text-xs font-semibold">
                    Kuota bulanan
                    <input className="field mt-1 w-28" type="number" min={1} max={1_000_000} defaultValue={tenant.monthly_batch_quota} disabled={readOnly || savingId === tenant.id} aria-label={`Kuota bulanan ${tenant.name}`} />
                  </label>
                  {!readOnly && <button type="button" className="btn-alt self-end" disabled={savingId === tenant.id} onClick={(event) => {
                    const input = event.currentTarget.parentElement?.querySelector<HTMLInputElement>("input[type=number]");
                    const quota = Number(input?.value);
                    if (Number.isInteger(quota) && quota >= 1 && quota <= 1_000_000) void updateTenant(tenant, { monthly_batch_quota: quota });
                    else setError("Kuota harus berupa bilangan bulat antara 1 dan 1.000.000.");
                  }}>{savingId === tenant.id ? "Menyimpan..." : "Simpan kuota"}</button>}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}