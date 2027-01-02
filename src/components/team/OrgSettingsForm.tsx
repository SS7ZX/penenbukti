"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/components/api";
import type { TenantSummary } from "@/types/auth";

type OrganizationSettings = Pick<TenantSummary, "id" | "slug" | "name" | "business_category" | "plan_tier" | "monthly_batch_quota" | "allow_owner_self_approve" | "status" | "is_demo">;

export function OrgSettingsForm({ initialSettings, canEdit }: { initialSettings: OrganizationSettings; canEdit: boolean }) {
  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    api<OrganizationSettings>("/api/org/settings")
      .then((data) => { if (!cancelled) setSettings(data); })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "Pengaturan tidak dapat dimuat."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const saved = await api<OrganizationSettings>("/api/org/settings", {
        name: settings.name,
        business_category: settings.business_category,
        allow_owner_self_approve: settings.allow_owner_self_approve,
      }, "PATCH");
      setSettings(saved);
      setNotice("Pengaturan organisasi berhasil disimpan.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Pengaturan tidak dapat disimpan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-brand">Profil organisasi</h2>
          <p className="mt-1 text-sm text-slate-600">Slug organisasi tidak dapat diubah setelah dibuat.</p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{settings.plan_tier} · kuota {settings.monthly_batch_quota}/bulan</span>
      </div>
      {loading && <p className="mt-3 text-sm" role="status">Memuat pengaturan...</p>}
      {error && <p className="mt-3 rounded bg-red-50 p-3 text-sm text-crit" role="alert">{error}</p>}
      {notice && <p className="mt-3 rounded bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{notice}</p>}
      {!canEdit && <p className="mt-3 rounded bg-amber-50 p-3 text-sm text-amber-950">Hanya pemilik organisasi yang dapat mengubah pengaturan.</p>}
      <form className="mt-5 space-y-4" onSubmit={submit}>
        <div>
          <label htmlFor="org-name" className="font-semibold">Nama organisasi</label>
          <input id="org-name" className="field" name="name" value={settings.name ?? ""} onChange={(event) => setSettings((current) => ({ ...current, name: event.target.value }))} required minLength={2} maxLength={120} disabled={!canEdit || saving || loading} />
        </div>
        <div>
          <label htmlFor="org-category" className="font-semibold">Kategori usaha</label>
          <input id="org-category" className="field" name="business_category" value={settings.business_category ?? ""} onChange={(event) => setSettings((current) => ({ ...current, business_category: event.target.value }))} required minLength={2} maxLength={100} disabled={!canEdit || saving || loading} />
        </div>
        <label className="flex items-start gap-3 rounded-md border border-slate-200 p-3">
          <input className="mt-1" type="checkbox" name="allow_owner_self_approve" checked={Boolean(settings.allow_owner_self_approve)} onChange={(event) => setSettings((current) => ({ ...current, allow_owner_self_approve: event.target.checked }))} disabled={!canEdit || saving || loading} />
          <span><span className="block font-semibold">Izinkan persetujuan mandiri pemilik</span><span className="block text-sm text-slate-600">Jika aktif, pemilik dapat menyetujui batch yang dibuatnya sendiri. Semua persetujuan tetap dicatat.</span></span>
        </label>
        {canEdit && <button className="btn" type="submit" disabled={saving || loading}>{saving ? "Menyimpan..." : "Simpan pengaturan"}</button>}
      </form>
      <p className="mt-4 text-xs text-slate-500">Slug: <code>{settings.slug}</code></p>
    </section>
  );
}