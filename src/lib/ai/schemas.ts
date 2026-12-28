import "server-only";
import { z } from "zod";

const s = z.string().nullable();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable();
const list = z.array(z.string());
const fields = (...names: [string, ...string[]]) => ({ unreadable_fields: z.array(z.enum(names)) });
const base = { confidence_map: z.record(z.string(), z.enum(["HIGH", "LOW_BLUR"])) };

export const VisualQualityResultSchema = z.object({ readability_status: z.enum(["CLEAR", "UNREADABLE_BLUR", "LOW_CONTRAST"]), unreadable_fields: list, quality_score: z.number().min(0).max(1), notes_id: z.string() });
export const ReceiptExtractionSchema = z.object({ supplier_name: s, material_name: s, lot_code: s, purchase_date: date, purchase_price_idr: z.number().nullable(), detected_allergens: list, label_raw_ingredients: s, ...fields("supplier_name", "material_name", "lot_code", "purchase_date", "purchase_price_idr"), ...base });
export const ProductionLogExtractionSchema = z.object({ product_name: s, batch_lot_ref: s, production_date: date, expiry_date: date, storage_instructions: s, declared_label_allergens: list, ...fields("product_name", "batch_lot_ref", "production_date", "expiry_date", "storage_instructions"), ...base });
export const CertificateExtractionSchema = z.object({ certificate_number: s, supplier_name: s, issuer: s, valid_until: date, cert_type: s, ...fields("certificate_number", "valid_until", "supplier_name", "issuer", "cert_type"), ...base });
export const AnomalyScanSchema = z.object({ raw_text: z.string(), has_injection: z.boolean(), suspicious_snippets: z.array(z.object({ text: z.string(), reason_id: z.string(), severity: z.enum(["WARNING", "CRITICAL"]) })) });
