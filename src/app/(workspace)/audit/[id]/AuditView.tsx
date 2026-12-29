"use client";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, type Detail } from "@/components/api";
import { Header } from "@/components/layout/Header";
import { DisclaimerBanner } from "@/components/layout/DisclaimerBanner";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { AgentActivityPanel } from "@/components/workspace/AgentActivityPanel";
import { FindingsCardList } from "@/components/audit/FindingsCardList";
import { SecurityAlertBanner } from "@/components/audit/SecurityAlertBanner";
import { AudioAuditBrief } from "@/components/audit/AudioAuditBrief";
import { ClarificationForm } from "@/components/audit/ClarificationForm";
import { Stepper } from "@/components/audit/Stepper";
import { NextAction } from "@/components/audit/NextAction";
import { label } from "@/components/labels";
import { PublishedCard } from "@/components/audit/PublishedCard";
import { ApprovalGateModal } from "@/components/audit/ApprovalGateModal";

export function AuditView() {
  const { id } = useParams<{ id: string }>();
  const [d, setD] = useState<Detail>();
  const [busy, setBusy] = useState(false), [open, setOpen] = useState(false), [error, setError] = useState("");
  const load = useCallback(() => api<Detail>(`/api/batches/${id}`).then(setD).catch((e: Error) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (!busy && d?.batch.status !== "INGESTING") return; const t = setInterval(load, 2000); return () => clearInterval(t); }, [busy, d?.batch.status, load]);
  const post = async (action: string, body: object | FormData = {}) => {
    setBusy(true); setError("");
    try { await api(`/api/batches/${id}/${action}`, body); setOpen(false); } catch (e) { setError((e as Error).message); setOpen(false); }
    await load(); setBusy(false);
  };
  if (!d) return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="panel" role={error ? "alert" : "status"} aria-live="polite">
          <p className="eyebrow">Batch pemeriksaan</p>
          <h1 className="mt-2 text-2xl font-extrabold text-brand">{error ? "Batch tidak dapat dimuat" : "Memuat batch"}</h1>
          <p className="mt-2 text-sm text-slate-600">{error || "Sedang mengambil status, dokumen, temuan, dan jejak audit."}</p>
        </div>
      </main>
    </>
  );
  const { batch: b, findings, passport } = d;
  const passed = findings.filter((f) => f.status === "PASS").length, ready = b.status === "READY_FOR_APPROVAL";
  return (<><Header /><main className="mx-auto grid max-w-6xl gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="eyebrow">Batch pemeriksaan</p>
          <h1 className="mt-2 text-3xl font-extrabold text-brand sm:text-4xl">{b.product_name}</h1>
        </div>
        <div className="flex items-center gap-2"><StatusBadge status={b.status} /><span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-bold text-slate-600">{b.batch_code}</span></div>
      </header>
      <DisclaimerBanner />
      {b.injection_detected && <SecurityAlertBanner snippets={b.quarantined_snippets} acknowledged={b.security_alert_acknowledged} />}
      <Stepper status={b.status} />
      <NextAction status={b.status}>
        {(b.status === "DRAFT" || b.status === "FAILED_SYSTEM") && <button className="btn" disabled={busy} onClick={() => post("analyze")}>{busy ? "Memeriksa…" : b.status === "FAILED_SYSTEM" ? "Jalankan ulang audit" : "Mulai audit"}</button>}
        {b.status === "INGESTING" && !busy && <button className="btn-alt" onClick={() => post("analyze")}>Macet lebih dari 6 menit? Jalankan ulang</button>}
        {ready && <button className="btn" disabled={busy} onClick={() => setOpen(true)}>Setujui & Terbitkan Paspor</button>}
      </NextAction>
      {findings.length > 0 && <><AudioAuditBrief text={`${passed} dari 6 aturan lulus. ${findings.filter((f) => f.status !== "PASS").map((f) => f.message).join(" ")}`} /><FindingsCardList findings={findings} fixable={b.status === "BLOCKED_NEEDS_CLARIFICATION"} /></>}
      {d.documents.some((x) => x.extracted_json) && <details className="panel text-sm"><summary className="font-semibold">Hasil pembacaan dokumen</summary>{d.documents.map((doc) => <dl key={doc.id} className="mt-3">{Object.entries(doc.extracted_json ?? {}).filter(([k, v]) => !["unreadable_fields", "confidence_map", "human_verified"].includes(k) && !Array.isArray(v)).map(([k, v]) => <div key={k} className="flex flex-wrap justify-between gap-2 border-t py-1"><dt className="capitalize">{label(k)}</dt><dd>{String(v ?? "-")} <span className="text-xs text-slate-700">{k === "purchase_price_idr" ? "Dihindari dari publik: harga modal" : (doc.extracted_json?.unreadable_fields as string[] | undefined)?.includes(k) ? "Buram, wajib diisi" : v === null ? "Tidak ada" : "Terbaca jelas"}</span></dd></div>)}</dl>)}</details>}
      {b.status === "BLOCKED_NEEDS_CLARIFICATION" && <div id="klarifikasi" className="scroll-mt-4"><ClarificationForm detail={d} busy={busy} onSubmit={(body) => post("clarify", body)} /></div>}
      {passport && <PublishedCard id={id} code={passport.public_code} email={passport.email_delivery_status} />}
      {open && <ApprovalGateModal detail={d} busy={busy} onClose={() => setOpen(false)} onApprove={(body) => post("approve", body)} />}
    </div>
    <div className="lg:sticky lg:top-5 lg:self-start"><AgentActivityPanel logs={d.logs} /></div>
  </main></>);
}
