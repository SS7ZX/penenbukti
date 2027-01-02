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

const DOC_LABELS: Record<string, string> = {
  RAW_MATERIAL_RECEIPT: "Nota bahan",
  PRODUCTION_LOG: "Log produksi",
  SUPPLIER_CERTIFICATE: "Sertifikat pemasok",
};

const ALLERGEN_FIELDS = new Set(["detected_allergens", "declared_label_allergens"]);

const RULE_FIELDS: Record<string, string[]> = {
  RULE_2_LOT_CONSISTENCY: ["lot_code", "batch_lot_ref"],
  RULE_3_CERTIFICATE_VALIDITY: ["valid_until", "production_date"],
  RULE_4_DATE_CHRONOLOGY: ["purchase_date", "production_date", "expiry_date"],
  RULE_5_ALLERGEN_COMPLIANCE: ["detected_allergens", "label_raw_ingredients", "declared_label_allergens"],
};

function getFieldBadges(
  key: string,
  value: unknown,
  unreadable: string[],
  humanVerified: string[],
  conflictFields: Set<string>,
): { text: string; className: string }[] {
  const badges: { text: string; className: string }[] = [];
  if (key === "purchase_price_idr") {
    badges.push({ text: "Dihindari dari publik: harga modal", className: "bg-slate-100 text-slate-700" });
    return badges;
  }
  const isUnreadable = unreadable.includes(key) && !humanVerified.includes(key);
  const hasAllergen = ALLERGEN_FIELDS.has(key) && Array.isArray(value) && value.length > 0;
  const hasConflict = conflictFields.has(key);
  if (isUnreadable) badges.push({ text: "Buram, wajib diisi", className: "bg-amber-100 text-amber-900" });
  if (hasAllergen) badges.push({ text: "Alergen terdeteksi", className: "bg-amber-100 text-amber-900" });
  if (hasConflict) badges.push({ text: "Konflik aturan", className: "bg-red-100 text-crit" });
  if (badges.length === 0) {
    if (value === null || (Array.isArray(value) && value.length === 0)) {
      badges.push({ text: "Tidak ada", className: "bg-slate-100 text-slate-600" });
    } else {
      badges.push({ text: "Terbaca jelas", className: "bg-emerald-100 text-ok" });
    }
  }
  return badges;
}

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
  const canAnalyze = d.allowed_actions?.["batch:analyze"]?.allowed ?? true;
  const canApprove = d.allowed_actions?.["batch:approve"]?.allowed ?? true;
  const conflictFields = new Set(findings.filter((f) => f.status !== "PASS").flatMap((f) => RULE_FIELDS[f.rule_code] ?? []));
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
      {error && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-crit">{error}</div>}
      {b.injection_detected && <SecurityAlertBanner snippets={b.quarantined_snippets} acknowledged={b.security_alert_acknowledged} />}
      {b.status === "FAILED_SYSTEM" && b.error_message && (
        <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-crit">{b.error_message}</p>
      )}
      <Stepper status={b.status} />
      <NextAction status={b.status}>
        {(b.status === "DRAFT" || b.status === "FAILED_SYSTEM") && canAnalyze && <button className="btn" disabled={busy} onClick={() => post("analyze")}>{busy ? "Memeriksa…" : b.status === "FAILED_SYSTEM" ? "Jalankan ulang audit" : "Mulai audit"}</button>}
        {b.status === "INGESTING" && !busy && canAnalyze && <button className="btn-alt" onClick={() => post("analyze")}>Macet lebih dari 6 menit? Jalankan ulang</button>}
        {ready && (canApprove
          ? <button className="btn" disabled={busy} onClick={() => setOpen(true)}>Setujui & Terbitkan Paspor</button>
          : <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Menunggu Penyetuju QA untuk mengesahkan batch ini sesuai prinsip Segregation of Duties.</p>)}
      </NextAction>
      {findings.length > 0 && <><AudioAuditBrief text={`${passed} dari 6 aturan lulus. ${findings.filter((f) => f.status !== "PASS").map((f) => f.message).join(" ")}`} /><FindingsCardList findings={findings} fixable={b.status === "BLOCKED_NEEDS_CLARIFICATION"} /></>}
      {d.documents.some((x) => x.extracted_json) && (
        <details className="panel text-sm">
          <summary className="font-semibold">Hasil pembacaan dokumen</summary>
          {d.documents.map((doc) => {
            const json = doc.extracted_json ?? {};
            const unreadable = Array.isArray(json.unreadable_fields) ? (json.unreadable_fields as string[]) : [];
            const humanVerified = Array.isArray(json.human_verified) ? (json.human_verified as string[]) : [];
            const entries = Object.entries(json).filter(([k, v]) => !["unreadable_fields", "confidence_map", "human_verified"].includes(k) && (!Array.isArray(v) || ALLERGEN_FIELDS.has(k)));
            return (
              <div key={doc.id} className="mt-4">
                <p className="font-semibold text-brand">{DOC_LABELS[doc.doc_type] ?? doc.doc_type}{doc.original_filename ? <span className="ml-2 font-normal text-xs text-slate-500">{doc.original_filename}</span> : null}</p>
                <dl className="mt-1">
                  {entries.map(([k, v]) => {
                    const displayValue = Array.isArray(v) ? (v.length ? v.map((item) => String(item).replaceAll("_", " ")).join(", ") : "-") : String(v ?? "-");
                    const badges = getFieldBadges(k, v, unreadable, humanVerified, conflictFields);
                    return (
                      <div key={k} className="flex flex-wrap items-center justify-between gap-2 border-t py-1.5">
                        <dt className="capitalize">{label(k)}</dt>
                        <dd className="flex flex-wrap items-center gap-1.5">
                          <span>{displayValue}</span>
                          {badges.map((badge) => (
                            <span key={badge.text} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge.className}`}>{badge.text}</span>
                          ))}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            );
          })}
        </details>
      )}
      {b.status === "BLOCKED_NEEDS_CLARIFICATION" && <div id="klarifikasi" className="scroll-mt-4"><ClarificationForm detail={d} busy={busy} onSubmit={(body) => post("clarify", body)} /></div>}
      {passport && <PublishedCard id={id} code={passport.public_code} email={passport.email_delivery_status} />}
      {open && <ApprovalGateModal detail={d} busy={busy} onClose={() => setOpen(false)} onApprove={(body) => post("approve", body)} />}
    </div>
    <div className="lg:sticky lg:top-5 lg:self-start"><AgentActivityPanel logs={d.logs} /></div>
  </main></>);
}
