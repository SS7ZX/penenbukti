export const FIELD_LABELS: Record<string, string> = {
  supplier_name: "nama pemasok", material_name: "nama bahan", lot_code: "kode lot", purchase_date: "tanggal pembelian", purchase_price_idr: "harga beli", label_raw_ingredients: "komposisi",
  product_name: "nama produk", batch_lot_ref: "lot produksi", production_date: "tanggal produksi", expiry_date: "tanggal kedaluwarsa", storage_instructions: "cara penyimpanan",
  certificate_number: "nomor sertifikat", valid_until: "masa berlaku sertifikat", cert_type: "jenis sertifikat", issuer: "penerbit", buyer_email: "email pembeli",
};
export const label = (key: string) => FIELD_LABELS[key] ?? key.replaceAll("_", " ");
