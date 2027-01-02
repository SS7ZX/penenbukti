const DOC: Record<string, string> = { RAW_MATERIAL_RECEIPT: "Nota", PRODUCTION_LOG: "Log produksi", SUPPLIER_CERTIFICATE: "Sertifikat" };
const ALLERGENS = ["kacang_tanah", "kacang_pohon", "kedelai", "susu", "gluten", "wijen", "telur", "seafood"];
import { label } from "../labels";
import type { Detail } from "../api";

const FIXABLE = ["supplier_name", "material_name", "lot_code", "purchase_date", "product_name", "batch_lot_ref", "production_date", "expiry_date", "certificate_number", "valid_until"];

export function ClarificationForm({ detail, busy, onSubmit }: { detail: Detail; busy: boolean; onSubmit: (body: object | FormData) => void }) {
  const { batch, documents } = detail;
  const canAckAllergen = detail.allowed_actions?.["batch:ack_allergen"]?.allowed ?? true;
  const canAckInjection = detail.allowed_actions?.["batch:ack_injection"]?.allowed ?? true;
  const blurred = documents.flatMap((d) => Object.keys(d.extracted_json ?? {}).filter((k) => FIXABLE.includes(k) && (d.extracted_json?.[k] === null || (d.extracted_json?.unreadable_fields as string[] | undefined)?.includes(k))).map((field) => ({ id: d.id, field, label: `${DOC[d.doc_type]}: ${label(field)}` })));
  return (<div className="panel space-y-4"><h2 className="font-bold">Lengkapi klarifikasi</h2>
    <form className="space-y-3" onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const payload: Record<string, unknown> = {
        buyer_email: f.get("email") || undefined,
        storage_instructions: f.get("storage") || undefined,
        overrides: blurred.flatMap((b) => { const value = f.get(`${b.id}:${b.field}`); return value ? [{ document_id: b.id, field: b.field, value, human_verified: true }] : []; }),
      };
      if (canAckAllergen) payload.declared_allergens = f.getAll("allergen");
      if (canAckInjection && !batch.security_alert_acknowledged && f.has("ack")) payload.security_alert_acknowledged = true;
      onSubmit(payload);
    }}>
      <label className="block text-sm">Email pembeli<input name="email" type="email" defaultValue={batch.buyer_email ?? ""} className="field" /></label>
      <label className="block text-sm">Cara penyimpanan<input name="storage" defaultValue={batch.storage_instructions ?? ""} className="field" /></label>
      {blurred.map((b) => <label key={b.id + b.field} className="block text-sm text-warn">{b.label} (tidak terbaca, isi setelah cek dokumen asli)<input type={/date|valid_until/.test(b.field) ? "date" : "text"} name={`${b.id}:${b.field}`} className="field" /></label>)}
      <fieldset disabled={!canAckAllergen} className={`text-sm ${canAckAllergen ? "" : "opacity-60"}`}>
        <legend className="font-semibold">Alergen yang tercantum di label</legend>
        {!canAckAllergen && <p className="mt-1 text-xs text-slate-600">Hanya Penyetuju QA yang dapat mengonfirmasi bagian ini.</p>}
        <div className="mt-2 grid gap-2 sm:grid-cols-2">{ALLERGENS.map((a) => <label key={a} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 capitalize has-checked:border-brand has-checked:bg-tint has-disabled:cursor-not-allowed"><input type="checkbox" name="allergen" value={a} defaultChecked={batch.declared_allergens.includes(a)} disabled={!canAckAllergen} /> {a.replace("_", " ")}</label>)}</div>
      </fieldset>
      {batch.injection_detected && !batch.security_alert_acknowledged && (
        <div className={`text-sm ${canAckInjection ? "" : "rounded-lg border border-slate-200 bg-slate-50 p-3 opacity-75"}`}>
          <label className="flex items-center gap-2"><input type="checkbox" name="ack" disabled={!canAckInjection} /> Saya sudah meninjau instruksi mencurigakan</label>
          {!canAckInjection && <p className="mt-1 text-xs text-slate-600">Hanya Penyetuju QA yang dapat mengonfirmasi bagian ini.</p>}
        </div>
      )}
      <button className="btn" disabled={busy}>Simpan dan audit ulang</button>
    </form>
    <form className="space-y-2 border-t pt-3 text-sm" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); for (const [k, v] of [...f]) if (!(v as File).size) f.delete(k); onSubmit(f); }}>
      {[["receipt", "Revisi nota"], ["production_log", "Revisi log produksi"], ["certificate", "Revisi sertifikat"]].map(([n, l]) => <label key={n} className="block">{l}<input type="file" name={n} accept=".pdf,.jpg,.jpeg,.png,.webp" className="block" /></label>)}
      <button className="btn-alt" disabled={busy}>Unggah revisi</button>
    </form>
    {batch.scenario_key === "s2" && <button className="btn-alt" disabled={busy} onClick={() => onSubmit({ use_scenario_revision: true })}>Ganti ke Berkas Revisi Valid</button>}
  </div>);
}
