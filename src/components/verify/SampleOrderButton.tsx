"use client";
import { useState } from "react";
import { api } from "../api";
export function SampleOrderButton({ code, onRefresh }: { code: string; onRefresh: () => void }) {
  const [url, setUrl] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  if (url) return <div className="panel space-y-3"><a className="btn block w-full sm:inline-block sm:w-auto" href={url} target="_blank" rel="noreferrer">Bayar dengan QRIS atau VA (Sandbox)</a><button className="btn-alt w-full sm:ml-2 sm:w-auto" onClick={onRefresh}>Perbarui status</button></div>;
  return (<details className="panel"><summary className="font-semibold text-brand">Pesan sampel (Rp 75.000 per paket)</summary><form className="mt-3 space-y-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(""); const f = Object.fromEntries(new FormData(e.currentTarget)); try { const r = await api<{ redirect_url: string }>("/api/orders/create", { ...f, quantity_packs: Number(f.quantity_packs), public_code: code }); setUrl(r.redirect_url); } catch (err) { setError((err as Error).message); } setBusy(false); }}>
    {[["buyer_name", "Nama", "text"], ["buyer_company", "Perusahaan", "text"], ["buyer_email", "Email", "email"], ["quantity_packs", "Jumlah paket", "number"]].map(([n, l, t]) => <label key={n} className="block text-sm">{l}<input required name={n} type={t} min={1} max={t === "number" ? 100 : undefined} inputMode={t === "email" ? "email" : undefined} autoComplete={n === "buyer_name" ? "name" : n === "buyer_company" ? "organization" : n === "buyer_email" ? "email" : undefined} defaultValue={t === "number" ? 1 : undefined} className="field" /></label>)}
    {error && <p role="alert" className="text-crit">{error}</p>}<button className="btn" disabled={busy}>Lanjut ke pembayaran</button></form></details>);
}
