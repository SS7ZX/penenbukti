export const REQUIRED_BY_DOC_TYPE: Record<string, readonly string[]> = {
  RAW_MATERIAL_RECEIPT: ["supplier_name", "material_name", "lot_code", "purchase_date"],
  PRODUCTION_LOG: ["product_name", "batch_lot_ref", "production_date", "expiry_date"],
  SUPPLIER_CERTIFICATE: ["certificate_number", "valid_until"],
};

export function mergeUnreadableFields(
  docType: string,
  extractedUnreadable: readonly string[] = [],
  qualityUnreadable: readonly string[] = [],
  humanVerified: readonly string[] = [],
): string[] {
  const allowed = Object.hasOwn(REQUIRED_BY_DOC_TYPE, docType) ? REQUIRED_BY_DOC_TYPE[docType] : [];
  if (allowed.length === 0) return [];
  const allowedSet = new Set(allowed);
  const verifiedSet = new Set(humanVerified);
  return [...new Set([...extractedUnreadable, ...qualityUnreadable])]
    .filter((f) => allowedSet.has(f) && !verifiedSet.has(f));
}
