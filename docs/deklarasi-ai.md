# Deklarasi Penggunaan AI — PanenBukti v2 (TracePass AI+)

Dokumen ini disusun sebagai catatan transparan penggunaan AI di dalam produk (*runtime*) maupun selama proses pengembangan untuk keperluan dokumentasi proyek dan penyusunan **Surat Pernyataan Orisinalitas** serta **Pitch Deck Final** (mengacu pada Guidebook Tech League 2026 hal. 12, 17, dan 20–21).

---

## 1. Penggunaan AI di Dalam Produk (*Runtime*)

PanenBukti v2 menggunakan **Google Gemini API** melalui SDK resmi `@google/genai` (model dikonfigurasi melalui variabel lingkungan `GEMINI_MODEL`, diakses secara *server-only* pada `src/lib/ai/gemini-client.ts`) secara terbatas dan terukur:

| Aspek | Peran AI (Gemini API) | Batasan & Pengaman Deterministik |
|---|---|---|
| Pembacaan & Ekstraksi Dokumen | Mengevaluasi keterbacaan visual dokumen unggahan (nota bahan, log produksi, sertifikat pemasok) dan mengekstrak field ke skema JSON terstruktur (`zod`). | Menerapkan prinsip *strict abstention*: field yang buram atau tidak terbaca wajib ditandai di `unreadable_fields` dan dilarang ditebak. |
| Deteksi Anomali Teks | Membantu menandai potensi instruksi tersembunyi (*prompt injection*) pada dokumen yang dibungkus penanda `<UNTRUSTED_DOCUMENT_DATA>`. | Dipadukan dengan pemindaian pola deterministik pada `src/lib/rules/injection-scanner.ts` dan dikarantina hingga diakui pemeriksa manusia. |
| Keputusan Kelulusan Audit | **Tidak digunakan.** AI tidak pernah memutuskan apakah suatu batch lulus atau layak terbit. | Seluruh 6 aturan kepatuhan dihitung 100% oleh kode deterministik tanpa LLM di `src/lib/rules/compliance-engine.ts`. |
| Persetujuan & Penerbitan Paspor | **Tidak digunakan.** AI tidak dapat menerbitkan paspor atau memalsukan persetujuan. | Persetujuan akhir wajib dilakukan oleh manusia (peran QA / sesuai kebijakan Segregation of Duties organisasi) dan dicatat pada jejak audit. |

---

## 2. Alat Bantu AI Selama Pengembangan

> **[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT]**
> Sebelum pengumpulan final, setiap anggota tim wajib mengonfirmasi, mengganti, atau melengkapi tabel di bawah ini dengan nama alat bantu AI yang benar-benar digunakan selama pengembangan agar 100% jujur dan konsisten dengan Surat Pernyataan Orisinalitas serta Pitch Deck Final.

| Nama Alat | Peran (`brainstorming` / `dokumentasi` / `debugging` / `refactoring` / lainnya) | Bagian yang Dibantu | Status Verifikasi Manusia |
|---|---|---|---|
| `[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT — contoh: isi nama alat AI yang dipakai tim]` | `[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT]` | `[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT]` | Seluruh kode, skema basis data, aturan kepatuhan, dan pengujian ditinjau, dijalankan, serta diverifikasi oleh tim pengembang melalui `npm test`, `npm run lint`, `npx tsc --noEmit`, dan `npm run build`. |
| `[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT — tambah baris jika tim memakai lebih dari satu alat]` | `[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT]` | `[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT]` | `[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT]` |

---

## 3. Deklarasi Basis Kode Sebelum 7 Desember 2026 (Guidebook hal. 20)

> **[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT]**
> Pilih dan lengkapi salah satu pernyataan faktual berikut sebelum pengumpulan final, lalu sesuaikan dengan Surat Pernyataan Orisinalitas:

- **Opsi A (100% baru selama periode lomba):** Seluruh basis kode repositori PanenBukti v2 (TracePass AI+) ditulis baru selama periode kompetisi Tech League 2026 (setelah 7 Desember 2026), tanpa menggunakan basis kode aplikasi yang telah ada sebelumnya (selain pustaka pihak ketiga berlisensi open-source yang tercantum pada `package.json` dan `README.md`).
- **Opsi B (Jika ada komponen/aset pra-ada sebelum 7 Desember 2026):** `[KONFIRMASI & LENGKAPI OLEH TIM SEBELUM SUBMIT — sebutkan secara jujur komponen/modul/template apa saja yang sudah ada sebelum 7 Desember 2026, jika ada, beserta porsi pengembangannya selama lomba]`.
