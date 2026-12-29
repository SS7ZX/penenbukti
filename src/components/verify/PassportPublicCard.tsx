import type { buildPublicPassportPayload } from "@/lib/security/redact";
import { formatDateWIB } from "@/lib/utils/format-date";
export type PublicPayload = ReturnType<typeof buildPublicPassportPayload>;

const Fact = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-4 border-t py-2"><dt className="text-slate-600">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>;

export const PassportPublicCard = ({ p }: { p: PublicPayload }) => {
  const allergens = p.declared_allergens.join(", ").replaceAll("_", " ");
  // Both sides are YYYY-MM-DD in WIB, so string comparison is safe.
  const expired = p.expiry_date < new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  return (<article className="sheet space-y-4 p-5 sm:p-6">
    <header><h1 className="text-3xl font-extrabold text-brand">{p.product_name}</h1><p className="mt-1 text-slate-600">{p.producer_name}</p></header>
    {expired && <p role="alert" className="rounded-lg bg-red-50 p-3 font-bold text-crit">Sudah lewat tanggal kedaluwarsa. Jangan diterima.</p>}
    <p className={`rounded-lg border-2 p-4 text-lg font-bold ${allergens ? "border-warn bg-amber-50 text-warn" : "border-ok bg-emerald-50 text-ok"}`}>{allergens ? `Mengandung alergen: ${allergens}` : "Tidak terdeteksi alergen mayor"}</p>
    <dl className="text-sm"><Fact k="Baik digunakan sampai" v={formatDateWIB(p.expiry_date)} /><Fact k="Diproduksi" v={formatDateWIB(p.production_date)} /><Fact k="Kode lot" v={p.lot_code} /><Fact k="Penyimpanan" v={p.storage_instructions} /><Fact k="Sertifikat pemasok berlaku sampai" v={formatDateWIB(p.certificate_summary.valid_until)} /><Fact k="Disetujui oleh" v={`${p.qa_approver_name}, ${formatDateWIB(p.approved_at)}`} /></dl>
    <details className="text-sm" open><summary className="font-bold">Yang sudah diperiksa</summary><ul className="mt-2 space-y-1">{p.rules_summary.map((r) => <li key={r.rule_code} className="flex justify-between gap-3"><span>{r.rule_label}</span><strong className={r.status === "PASS" ? "text-ok" : "text-crit"}>{r.status === "PASS" ? "Lulus" : "Gagal"}</strong></li>)}</ul></details>
    <p className="text-sm">Harga modal dan berkas asli disembunyikan.</p><p className="border-t pt-3 text-xs">{p.legal_disclaimer}</p></article>);
};
