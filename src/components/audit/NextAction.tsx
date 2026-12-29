const COPY: Record<string, [string, string]> = {
  DRAFT: ["Mulai audit", "Tiga dokumen sudah diterima. Audit memeriksa isi dan menjalankan 6 aturan."],
  INGESTING: ["Sedang memeriksa dokumen", "Bisa memakan 1 sampai 2 menit. Jejak audit diperbarui otomatis."],
  BLOCKED_NEEDS_CLARIFICATION: ["Ada yang perlu kamu selesaikan", "Perbaiki aturan yang ditandai di bawah, lalu audit ulang."],
  READY_FOR_APPROVAL: ["Semua aturan lulus", "Periksa hasilnya, lalu setujui sebagai penanggung jawab QA."],
  PUBLISHED: ["Paspor sudah terbit", "Bagikan halaman verifikasi atau unduh PDF."],
  SAMPLE_ORDERED: ["Sampel sudah dibayar", "Siapkan pengiriman sampel untuk pembeli."],
  FAILED_SYSTEM: ["Audit tidak selesai", "Gangguan teknis bukan hasil lulus atau gagal aturan. Tinjau pesan galat, lalu jalankan ulang audit."],
};
export const NextAction = ({ status, children }: { status: string; children?: React.ReactNode }) => (
  <section aria-live="polite" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200/70 bg-gradient-to-r from-tint to-white p-5 shadow-sm"><div className="max-w-xl"><h2 className="text-lg font-extrabold text-brand">{COPY[status]?.[0]}</h2><p className="mt-1 text-sm leading-6 text-slate-600">{COPY[status]?.[1]}</p></div>{children}</section>
);
