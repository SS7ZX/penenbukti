"use client";
import { useEffect, useRef, useState } from "react";
import type { Detail } from "../api";
export function ApprovalGateModal({ detail, busy, onClose, onApprove }: { detail: Detail; busy: boolean; onClose: () => void; onApprove: (body: object) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(""), [agreed, setAgreed] = useState(false);
  useEffect(() => ref.current?.showModal(), []);
  return (<dialog ref={ref} onClose={onClose} aria-labelledby="approval-heading" className="m-auto w-[min(36rem,92vw)] rounded-lg p-5"><h2 id="approval-heading" className="text-lg font-bold">Setujui dan terbitkan paspor</h2>
    <div className="my-3 grid gap-3 text-sm sm:grid-cols-2"><div className="rounded-lg bg-tint p-3"><strong>Akan dilihat pembeli</strong><p>{detail.batch.product_name}</p><p>Penyimpanan: {detail.batch.storage_instructions}</p><p>Alergen: {[...new Set([...detail.batch.declared_allergens, ...((detail.documents.find((x) => x.doc_type === "PRODUCTION_LOG")?.extracted_json?.declared_label_allergens as string[]) ?? [])])].join(", ").replaceAll("_", " ") || "tidak ada"}</p><p>Lot, tanggal, ringkasan sertifikat, 6 aturan, namamu.</p></div>
      <div className="rounded-lg bg-slate-200 p-3"><strong>Tetap privat</strong><p>Harga beli: {String(detail.documents.find((x) => x.doc_type === "RAW_MATERIAL_RECEIPT")?.extracted_json?.purchase_price_idr ?? "tidak tercatat")}</p><p>Email pembeli: {detail.batch.buyer_email}</p><p>Berkas asli dan nota mentah.</p></div></div>
    <label className="block text-sm">Nama penanggung jawab QA<input value={name} onChange={(e) => setName(e.target.value)} className="field" /></label>
    <label className="my-3 flex gap-2 text-sm"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />Saya bertanggung jawab atas keaslian dokumen sumber dan keamanan pangan batch ini.</label>
    <div className="flex gap-2"><button className="btn" disabled={busy || !agreed || !name.trim()} onClick={() => onApprove({ qa_approver_name: name.trim(), declaration_accepted: agreed })}>Terbitkan paspor</button><button className="btn-alt" onClick={onClose}>Batal</button></div>
  </dialog>);
}
