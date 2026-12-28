const files = (dir: string, receipt: string, certificate: string) => ({
  receipt: `${dir}/${receipt}`, production_log: `${dir}/log-produksi.pdf`, certificate: `${dir}/${certificate}`,
});

export const SCENARIOS = {
  s1: { product_name: "Kopi Arabika Gayo", producer_name: "Kopi Nusaloka Bogor", buyer_email: null, storage_instructions: null,
    files: files("s1-kopi-nusaloka", "nota-bahan.pdf", "sertifikat-pemasok.pdf"), revision: null },
  s2: { product_name: "Madu Multiflora", producer_name: "Madu Lestari Cibinong", buyer_email: "pembeli@example.com", storage_instructions: "Simpan di tempat sejuk dan kering.",
    files: files("s2-madu-lestari", "nota-bahan-buram.pdf", "sertifikat-expired.pdf"),
    revision: { receipt: "s2-madu-lestari/revisi-valid/nota-bahan-valid.pdf", certificate: "s2-madu-lestari/revisi-valid/sertifikat-valid.pdf" } },
  s3: { product_name: "Granola Tropis", producer_name: "Camilan Lembah Salak", buyer_email: "pembeli@example.com", storage_instructions: "Simpan tertutup di tempat kering.",
    files: files("s3-granola-lembah-salak", "nota-bahan.pdf", "sertifikat-pemasok.pdf"), revision: null },
} as const;
export type ScenarioKey = keyof typeof SCENARIOS;
