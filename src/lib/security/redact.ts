import "server-only";
import type { Finding } from "../../types/batch";

export interface PublicPassportSource {
  public_code: string; batch_code: string; product_name: string; producer_name: string; lot_code: string;
  production_date: string; expiry_date: string; storage_instructions: string;
  certificate: { cert_type: string | null; issuer: string | null; valid_until: string; certificate_number: string };
  declared_allergens: string[]; findings: Finding[]; security_injection_neutralized: boolean;
  qa_approver_name: string; approved_at: string;
}

/** Allowlist: every public field is copied by name, so extra private properties never pass through. */
export function buildPublicPassportPayload(s: PublicPassportSource) {
  return {
    public_code: s.public_code, batch_code: s.batch_code, product_name: s.product_name, producer_name: s.producer_name,
    lot_code: s.lot_code, production_date: s.production_date, expiry_date: s.expiry_date, storage_instructions: s.storage_instructions,
    certificate_summary: {
      cert_type: s.certificate.cert_type, issuer: s.certificate.issuer, valid_until: s.certificate.valid_until,
      certificate_number: `****${s.certificate.certificate_number.length > 4 ? s.certificate.certificate_number.slice(-4) : ""}`,
    },
    declared_allergens: [...s.declared_allergens],
    rules_summary: s.findings.map(({ rule_code, rule_label, status }) => ({ rule_code, rule_label, status })),
    security_injection_neutralized: s.security_injection_neutralized,
    qa_approver_name: s.qa_approver_name, approved_at: s.approved_at,
    legal_disclaimer: "Pra-audit internal produsen, bukan sertifikasi resmi BPOM, PIRT, atau Halal. Tanggung jawab keaslian dokumen dan keamanan pangan ada pada penyetuju QA.",
  };
}
