export type BatchStatus = "DRAFT" | "INGESTING" | "BLOCKED_NEEDS_CLARIFICATION" | "READY_FOR_APPROVAL" | "PUBLISHED" | "SAMPLE_ORDERED" | "FAILED_SYSTEM";

export interface AuditInput {
  receipt: { supplier_name: string | null; material_name: string | null; lot_code: string | null; purchase_date: string | null; detected_allergens: string[]; label_raw_ingredients: string | null };
  productionLog: { product_name: string | null; batch_lot_ref: string | null; production_date: string | null; expiry_date: string | null; declared_label_allergens: string[] };
  certificate: { certificate_number: string | null; valid_until: string | null };
  batch: { storage_instructions: string | null; buyer_email: string | null; declared_allergens: string[]; injection_detected: boolean; security_alert_acknowledged: boolean };
  /** Field names still unreadable, after removing human-verified overrides. */
  unreadableFields: string[];
}

export interface Finding {
  rule_code: string;
  rule_label: string;
  status: "PASS" | "FAIL" | "QUARANTINED";
  severity: "INFO" | "WARNING" | "CRITICAL";
  message: string;
}
