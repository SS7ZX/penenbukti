import type { AuditInput, Finding } from "../../types/batch";
import { findAllergens } from "./allergen-dictionary";
import { label } from "../../components/labels";

export const todayWIB = (now = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

const isDate = (v: string | null): v is string => {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};
const normalizeLot = (v: string | null) => (v ?? "").trim().toUpperCase().replace(/\s+/g, " ");

export function evaluateCompliance(input: AuditInput, today = todayWIB()) {
  const { receipt: r, productionLog: p, certificate: c, batch: b } = input;
  const findings: Finding[] = [];
  const add = (rule_code: string, rule_label: string, ok: boolean, pass: string, fail: string) =>
    findings.push({ rule_code, rule_label, status: ok ? "PASS" : "FAIL", severity: ok ? "INFO" : "CRITICAL", message: ok ? pass : fail });

  const required: Record<string, string | null> = {
    supplier_name: r.supplier_name, material_name: r.material_name, lot_code: r.lot_code, purchase_date: r.purchase_date,
    product_name: p.product_name, batch_lot_ref: p.batch_lot_ref, production_date: p.production_date, expiry_date: p.expiry_date,
    certificate_number: c.certificate_number, valid_until: c.valid_until, storage_instructions: b.storage_instructions,
    buyer_email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.buyer_email ?? "") ? b.buyer_email : null,
  };
  const missing = [...new Set([...Object.keys(required).filter((k) => !required[k]?.trim()), ...input.unreadableFields])];
  add("RULE_1_COMPLETENESS_ANTI_BLUR", "Kelengkapan dan keterbacaan data", missing.length === 0,
    "Semua data wajib lengkap dan terbaca.", `Lengkapi atau verifikasi: ${missing.map(label).join(", ")}.`);

  const lot = normalizeLot(r.lot_code);
  add("RULE_2_LOT_CONSISTENCY", "Konsistensi kode lot", lot !== "" && lot === normalizeLot(p.batch_lot_ref),
    "Kode lot pada nota dan log produksi sama.", "Kode lot pada nota bahan dan log produksi tidak cocok atau kosong.");

  add("RULE_3_CERTIFICATE_VALIDITY", "Masa berlaku sertifikat pemasok",
    isDate(c.valid_until) && isDate(p.production_date) && c.valid_until >= p.production_date && c.valid_until >= today,
    "Sertifikat berlaku saat produksi dan masih berlaku hari ini.", "Sertifikat pemasok kedaluwarsa atau tanggalnya tidak dapat diverifikasi.");

  add("RULE_4_DATE_CHRONOLOGY", "Urutan tanggal",
    isDate(r.purchase_date) && isDate(p.production_date) && isDate(p.expiry_date) && r.purchase_date <= p.production_date && p.production_date < p.expiry_date,
    "Urutan pembelian, produksi, dan kedaluwarsa wajar.", "Urutan tanggal pembelian, produksi, dan kedaluwarsa tidak valid.");

  // Fail-safe: a reported allergen the dictionary cannot map is never silently dropped.
  const unknown = r.detected_allergens.filter((a) => findAllergens(a).length === 0);
  const found = findAllergens([...r.detected_allergens, r.label_raw_ingredients ?? ""].join(", "));
  const declared = new Set(findAllergens([...p.declared_label_allergens, ...b.declared_allergens].join(", ")));
  const undeclared = [...found.filter((a) => !declared.has(a)), ...unknown];
  add("RULE_5_ALLERGEN_COMPLIANCE", "Deklarasi alergen", undeclared.length === 0,
    "Semua alergen yang terdeteksi sudah dideklarasikan.", `Alergen belum dideklarasikan atau perlu diperiksa: ${undeclared.join(", ").replaceAll("_", " ")}.`);

  const quarantined = b.injection_detected && !b.security_alert_acknowledged;
  findings.push({
    rule_code: "RULE_6_PROMPT_INJECTION_QUARANTINE",
    rule_label: "Keamanan isi dokumen",
    status: quarantined ? "QUARANTINED" : "PASS",
    severity: quarantined ? "CRITICAL" : b.injection_detected ? "WARNING" : "INFO",
    message: quarantined ? "Instruksi mencurigakan ditemukan di dokumen dan dikarantina. Tinjau sebelum melanjutkan."
      : b.injection_detected ? "Instruksi mencurigakan telah dinetralkan dan diakui oleh pemeriksa." : "Tidak ditemukan instruksi mencurigakan.",
  });

  const passed = findings.filter((f) => f.status === "PASS").length;
  const canApprove = findings.length === 6 && passed === 6;
  const audioSummaryTextId = canApprove
    ? "Enam dari enam aturan lulus. Batch siap ditinjau oleh penanggung jawab mutu."
    : `${passed} dari enam aturan lulus. ${findings.filter((f) => f.status !== "PASS").map((f) => f.message.replaceAll("_", " ")).join(" ")}`;
  return { findings, canApprove, audioSummaryTextId };
}
