# PanenBukti v2 (TracePass AI+)

## 1. Project Header

**PanenBukti v2 (TracePass AI+)** adalah aplikasi pra-audit internal berbasis web untuk UMKM pangan yang memeriksa kelengkapan, konsistensi, masa berlaku sertifikat, kronologi tanggal, deklarasi alergen, dan keamanan isi dokumen batch produksi sebelum dikirim ke pembeli B2B.

- **Kompetisi & Cabang:** Tech League 2026 GDGoC IPB — Kategori **Software Development**
- **Tema:** *Agentic Era: Human-AI Collaboration in the Digital Economy*
- **Batas Hukum:** PanenBukti adalah alat bantu pra-audit internal produsen, **bukan** sertifikasi resmi BPOM, PIRT, maupun Halal/SIHALAL. Tanggung jawab keaslian dokumen dan keamanan pangan tetap berada pada penyetuju QA organisasi.

---

## 2. Key Features

### Pemenuhan Empat Syarat Tema
| Syarat Tema | Implementasi di PanenBukti v2 |
|---|---|
| **Lebih dari teks** | Menghasilkan PDF Paspor (`pdf-lib`), halaman verifikasi publik + QR Code (`qrcode`), ringkasan suara (*Audio Audit Brief*), notifikasi email (`resend`) & Telegram, serta checkout pemesanan sampel via Midtrans Sandbox. |
| **Pemanggilan alat (*tool calling & audit trail*)** | Setiap tahap ekstraksi AI, pemindaian anomali, evaluasi aturan, klarifikasi, dan penerbitan tercatat di `agent_activity_logs` serta `security_audit_logs`. |
| **Dekomposisi tugas** | Memproses 3 jenis dokumen batch (nota bahan, log produksi, sertifikat pemasok), memindai injeksi prompt, menjalankan 6 aturan kepatuhan deterministik, berhenti untuk klarifikasi manusia bila perlu, lalu menerbitkan paspor. |
| **Manusia sebagai penentu** | Server menolak penerbitan paspor apabila 6/6 aturan belum `PASS` atau pernyataan tanggung jawab QA belum disetujui. Mendukung prinsip *Segregation of Duties* (SoD) multi-tenant. |

### Kapabilitas Utama Lainnya
- **3 Skenario Uji 1-Klik (`/scan`):** Simulasi instan tanpa login untuk *Kopi Arabika Gayo* (S1), *Madu Multiflora* beserta alur unggah revisi valid (S2), dan *Granola Tropis* dengan deteksi alergen & karantina injeksi teks (S3).
- **Audio Audit Brief:** Ringkasan hasil evaluasi 6 aturan dalam format audio/teks untuk membantu peninjauan cepat oleh penyetuju mutu.
- **Multi-Tenant RBAC & Segregation of Duties:** Peran terpisah (`super_admin`, `org_owner`, `qa_approver`, `operator`) dengan isolasi organisasi berbasis Supabase RLS dan kebijakan *four-eyes approval*.
- **Integritas Allowlist & SHA-256:** Payload paspor publik disusun melalui allowlist eksplisit (menyembunyikan data privat seperti harga modal) dan diverifikasi ulang menggunakan hash SHA-256 kanonik.
- **Transaksi Sampel Midtrans Sandbox & Lookup Token:** Pembeli dapat memesan sampel produk langsung dari paspor terverifikasi dan memeriksa status pesanan menggunakan `order_id` + `lookup_token`.
- **Verifikasi Publik & Unduh PDF:** Halaman `/verify/<kode>` dan endpoint `/api/verify/<kode>/pdf` terbuka tanpa login dengan pemeriksaan integritas SHA-256.

---

## 3. Tech Stack & Architecture

### Arsitektur Sistem (4 Zona)
```
Dokumen Batch (Nota, Log, Sertifikat)
   │
   ▼
[1. AI Extraction — @google/genai]
    • Evaluasi keterbacaan visual & ekstraksi JSON (strict abstention)
    • Data dibungkus <UNTRUSTED_DOCUMENT_DATA> (tidak dipercaya langsung)
   │
   ▼
[2. Deterministic Compliance Engine — tanpa LLM]
    • 6 aturan tetap (kelengkapan, lot, sertifikat, kronologi, alergen, injeksi)
    • Berhenti untuk klarifikasi manusia jika ada temuan
    • Persetujuan akhir wajib oleh manusia (QA / SoD)
   │
   ▼
[3. Integrity & Security Layer]
    • Allowlist payload publik + Canonical JSON + SHA-256
    • Multi-tenant RLS, RBAC, & rate limit sandbox berbasis DB
   │
   ▼
[4. Verifiable Outputs]
    • Paspor Publik (/verify/<kode>) & QR Code
    • Unduh PDF (/api/verify/<kode>/pdf)
    • Audio Audit Brief, Email (Resend), Telegram, & Midtrans Sandbox
```

### Versi Utama & Daftar Dependensi Terverifikasi
Seluruh versi terpasang dan lisensi di bawah ini diverifikasi langsung dari `package.json` dan `node_modules/*/package.json`:

#### Runtime & Framework (`dependencies`)
| Paket | Versi Terpasang | Lisensi | Peran |
|---|---|---|---|
| `next` | `16.5.3` | `MIT` | Framework full-stack App Router, Proxy, & Route Handlers |
| `react` | `19.3.1` | `MIT` | Pustaka UI deklaratif |
| `react-dom` | `19.3.1` | `MIT` | Renderer DOM untuk React |
| `@google/genai` | `3.12.0` | `Apache-2.0` | SDK resmi Google Gemini API untuk ekstraksi terstruktur |
| `@supabase/supabase-js` | `2.121.0` | `MIT` | Klien PostgreSQL, Auth, & Storage Supabase |
| `@supabase/ssr` | `0.12.7` | `MIT` | Manajemen sesi SSR berbasis cookie untuk Next.js |
| `zod` | `4.6.7` | `MIT` | Validasi skema input API & JSON schema ekstraksi |
| `pdf-lib` | `1.17.1` | `MIT` | Pembuatan dokumen PDF Paspor Batch secara server-side |
| `qrcode` | `1.5.4` | `MIT` | Generator QR Code menuju URL verifikasi publik |
| `resend` | `6.51.2` | `MIT` | Pengiriman email notifikasi paspor (opsional) |
| `lucide-react` | `1.96.0` | `ISC` | Ikon antarmuka |
| `server-only` | `0.0.1` | `MIT` | Penjaga agar modul rahasia tidak terbawa ke bundle klien |

#### Development & Build (`devDependencies`)
| Paket | Versi Terpasang | Lisensi |
|---|---|---|
| `typescript` | `5.9.3` | `Apache-2.0` |
| `tailwindcss` | `4.3.3` | `MIT` |
| `@tailwindcss/turbopack` | `4.3.3` | `MIT` |
| `eslint` | `10.17.0` | `MIT` |
| `eslint-config-next` | `16.5.3` | `MIT` |
| `tsx` | `4.23.16` | `MIT` |
| `@types/node` | `20.19.43` | `MIT` |
| `@types/react` | `19.3.4` | `MIT` |
| `@types/react-dom` | `19.3.0` | `MIT` |
| `@types/qrcode` | `1.5.6` | `MIT` |

---

## 4. System Prerequisites

- **Node.js:** versi `20.9` atau lebih baru (beserta `npm`)
- **Supabase Project:** menyediakan PostgreSQL (dengan RLS), Auth, dan Storage
- **Google Gemini API Key:** untuk menjalankan ekstraksi dokumen AI
- **Layanan Opsional:**
  - Akun **Midtrans Sandbox** (untuk simulasi pembayaran pesanan sampel)
  - API key **Resend** (untuk pengiriman email notifikasi)
  - **Telegram Bot Token & Chat ID** (untuk notifikasi operasional)

---

## 5. Environment Variables

Salin `.env.example` menjadi `.env.local` dan lengkapi variabel berikut:

| Variabel | Status | Keterangan |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Wajib | Origin publik aplikasi (contoh `http://localhost:3000` di lokal atau domain HTTPS publik di production) untuk QR Code, email, metadata kanonik, dan sitemap. |
| `NEXT_PUBLIC_SUPABASE_URL` | Wajib | URL project Supabase. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Wajib | Public anon key project Supabase. |
| `SUPABASE_SERVICE_ROLE_KEY` | Wajib (Server-only) | Service role key Supabase. Jangan pernah diekspos ke klien atau di-commit. |
| `GEMINI_API_KEY` | Wajib (Server-only) | API key Google Gemini untuk ekstraksi dokumen. |
| `GEMINI_MODEL` | Wajib | Nama model Gemini yang digunakan (misalnya model flash/pro yang aktif di akun Gemini Anda). |
| `GEMINI_TIMEOUT_MS` | Opsional | Batas waktu per panggilan Gemini dalam milidetik (default `40000`, rentang `5000`–`120000`). |
| `SANDBOX_SESSION_SECRET` | Wajib saat `NODE_ENV=production` | Secret penandatangan cookie sesi sandbox terisolasi. Jika diisi (di semua environment, lokal maupun production), nilainya wajib minimal 32 karakter atau aplikasi akan melempar error. |
| `DEMO_MODE_ENABLED` | Opsional (`true`/`false`) | Mengaktifkan tombol login akun demo pada antarmuka masuk. |
| `DEMO_ADMIN_READONLY` | Opsional (`true`/`false`) | Menjaga akun admin demo dalam mode baca-saja (*read-only*). |
| `DEMO_SEED_PASSWORD` | Wajib saat `DEMO_MODE_ENABLED=true` atau saat seeding | Kata sandi akun demo; wajib tersedia baik saat menjalankan seed demo maupun di runtime aplikasi ketika `DEMO_MODE_ENABLED=true` (`POST /api/auth/demo-login`). Jangan pernah ditulis ke repositori. |
| `APP_IP_HASH_SALT` | Opsional | Salt tambahan untuk hashing alamat IP pada log keamanan & rate limit. |
| `MIDTRANS_SERVER_KEY` | Opsional | Server key Midtrans Sandbox. |
| `MIDTRANS_CLIENT_KEY` | Opsional | Client key Midtrans Sandbox. |
| `MIDTRANS_SIGNATURE_SECRET_KEY` | Opsional | Signature Secret Key untuk memverifikasi notifikasi HTTP Midtrans. Wajib untuk akun Midtrans baru (setelah 28 Oktober 2026); jika kosong, aplikasi memakai `MIDTRANS_SERVER_KEY` seperti perilaku lama. |
| `MIDTRANS_IS_PRODUCTION` | Opsional (`false`) | Harus bernilai `false`; aplikasi hanya mendukung mode Sandbox. |
| `RESEND_API_KEY` | Opsional | API key Resend untuk notifikasi email. |
| `RESEND_FROM_EMAIL` | Opsional | Alamat pengirim email (default `.env.example`: `onboarding@resend.dev`). |
| `TELEGRAM_BOT_TOKEN` | Opsional | Token bot Telegram untuk notifikasi. |
| `TELEGRAM_CHAT_ID` | Opsional | Chat ID tujuan notifikasi Telegram. |

---

## 6. Getting Started

1. **Instal dependensi secara bersih:**
   ```bash
   npm ci
   ```
2. **Jalankan seluruh migrasi database secara berurutan di Supabase SQL Editor:**
   1. `supabase/migrations/0001_init_schema_rls.sql`
   2. `supabase/migrations/0002_auth_multitenant_rbac.sql`
   3. `supabase/migrations/0003_passport_delivery_and_ratelimit_idx.sql`
3. **Siapkan environment variables:**
   Salin `.env.example` menjadi `.env.local` lalu isi nilai wajib (`NEXT_PUBLIC_APP_URL`, kredensial Supabase, `GEMINI_API_KEY`, `GEMINI_MODEL`, `SANDBOX_SESSION_SECRET`).
4. **Generate berkas skenario uji sintetis:**
   ```bash
   npm run generate:scenarios
   ```
5. **(Opsional) Siapkan akun demo Multi-Tenant RBAC:**
   Pastikan `DEMO_MODE_ENABLED=true` serta `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, dan `DEMO_SEED_PASSWORD` (minimal 8 karakter) sudah diisi di `.env.local`. Karena `npm run seed:auth` (`tsx scripts/seed-demo-auth.ts`) membaca `process.env` secara langsung dan tidak memuat `.env.local` otomatis, muat file env secara eksplisit dengan `tsx --env-file` atau ekspor variabelnya ke shell terlebih dahulu sebelum menjalankan `npm run seed:auth`:
   ```bash
   npx tsx --env-file=.env.local scripts/seed-demo-auth.ts
   # atau setelah mengekspor env ke shell:
   npm run seed:auth
   ```
6. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
7. **Konfigurasi webhook Midtrans Sandbox (opsional jika menguji pembayaran):**
   Atur *Payment Notification URL* di dashboard Midtrans Sandbox ke:
   ```
   https://<domain-anda>/api/orders/webhook
   ```
8. **Verifikasi pengujian, lint, dan build:**
   ```bash
   npm test
   npm run lint
   npm run build
   ```

---

## 7. Usage Example

### A. Jalur Zero-Friction (`/scan`)
Buka `/scan` tanpa perlu login untuk mencoba tiga skenario sintetis bawaan:
| Skenario | Produk & Produsen Fiktif | Alur & Perilaku yang Diharapkan |
|---|---|---|
| **S1** | *Kopi Arabika Gayo* — Kopi Nusaloka Bogor | Audit tertahan pada status klarifikasi hingga `buyer_email` dan `storage_instructions` dilengkapi oleh pengguna. |
| **S2** | *Madu Multiflora* — Madu Lestari Cibinong | Audit gagal akibat nota buram dan sertifikat kedaluwarsa; gunakan aksi **Ganti ke Berkas Revisi Valid** untuk mengganti dokumen dan meluluskan 6/6 aturan. |
| **S3** | *Granola Tropis* — Camilan Lembah Salak | Aturan alergen menahan batch dan instruksi mencurigakan (*prompt injection*) dikarantina; centang deklarasi alergen serta akui tinjauan peringatan keamanan sebelum persetujuan. |

### B. Halaman Panduan Publik
Halaman utama `/` menyajikan ringkasan dengan tautan ke halaman panduan khusus:
| Rute | Keterangan |
|---|---|
| `/alur` | Tahapan pemeriksaan dokumen hingga persetujuan QA |
| `/dokumen` | Daftar 3 dokumen wajib, field yang diekstrak, format, dan batas unggahan |
| `/pemeriksaan` | Penjelasan 6 aturan kepatuhan dan batas makna temuan |
| `/hasil` | Arti setiap status batch dan langkah tindak lanjut |
| `/paspor` | Struktur paspor publik dan mekanisme verifikasi integritas |
| `/faq` | Pertanyaan umum dan batas penggunaan aplikasi |

### C. Verifikasi Publik & Unduh PDF
- **Halaman verifikasi paspor:** `/verify/<kode>` (terbuka untuk publik tanpa login). Menampilkan status validitas hash SHA-256, badge penanda apabila paspor dibuat dari mode simulasi (`is_sandbox`) atau disetujui mandiri oleh pemilik usaha (`self_approved_by_owner`), tombol unduh PDF, serta fitur pemesanan sampel uji yang melacak status lewat `order_id` dan `lookup_token` (`GET /api/orders/status?order_id=...&token=<lookup_token>`).
- **Unduh PDF Paspor (publik & read-only):** `GET /api/verify/<kode>/pdf` memverifikasi ulang payload kanonik dan hash SHA-256 sebelum mengembalikan berkas PDF paspor.

---

## 8. Demo Credentials

Tidak ada kata sandi yang ditulis di dalam repositori ini. Penguji dapat mencoba aplikasi melalui dua jalur:

1. **Sandbox Tanpa Login (`/scan`):** Langsung terbuka tanpa akun untuk menguji Skenario S1, S2, dan S3 secara penuh.
2. **Akun Demo Multi-Tenant RBAC (`/login`):** Tersedia saat `DEMO_MODE_ENABLED=true` (yang mewajibkan `DEMO_SEED_PASSWORD` disetel di runtime aplikasi) dan akun telah disiapkan melalui seeding (`npx tsx --env-file=.env.local scripts/seed-demo-auth.ts` atau `npm run seed:auth` dengan env terekspor):
   | Email Demo | Peran (`role`) | Organisasi / Cakupan | Catatan |
   |---|---|---|---|
   | `admin@panenbukti.demo` | `super_admin` | Konsol Admin Platform | Mode baca-saja saat `DEMO_ADMIN_READONLY=true` |
   | `owner@nusaloka.demo` | `org_owner` | Kopi Nusaloka Bogor (`PRO`) | `allow_owner_self_approve: false` (SoD aktif) |
   | `qa@nusaloka.demo` | `qa_approver` | Kopi Nusaloka Bogor (`PRO`) | Penyetuju QA terpisah dari operator |
   | `operator@nusaloka.demo` | `operator` | Kopi Nusaloka Bogor (`PRO`) | Dapat mengunggah & menjalankan audit, tidak dapat menyetujui |
   | `owner@madulestari.demo` | `org_owner` | Madu Lestari Cibinong (`FREE`) | `allow_owner_self_approve: true` |

   - **Kata Sandi Akun Demo:** Ditetapkan secara lokal melalui `DEMO_SEED_PASSWORD` (wajib baik saat seeding maupun di runtime ketika `DEMO_MODE_ENABLED=true`) dan diberikan terpisah kepada juri/penilai pada lembar pengumpulan resmi.

---

## 9. License & Acknowledgments

- **Lisensi:** Proyek ini dirilis di bawah **MIT License** — lihat berkas [LICENSE](LICENSE).
- **Batas Hukum:** PanenBukti v2 adalah alat pra-audit internal dan bukan pengganti sertifikasi resmi BPOM, PIRT, maupun Halal/SIHALAL.
- **Deklarasi Penggunaan AI:** Penjelasan transparan penggunaan AI di dalam produk maupun selama pengembangan tercantum pada [docs/deklarasi-ai.md](docs/deklarasi-ai.md).
- **Atribusi Open-Source & Tipografi:**
  - Dibangun di atas Next.js, React, TypeScript, Tailwind CSS, Supabase, Zod, `pdf-lib`, `qrcode`, `lucide-react`, Resend, dan Google GenAI SDK (`@google/genai`) sesuai tabel lisensi pada Bagian 3.
  - Menggunakan Google Fonts **`Plus Jakarta Sans`** dan **`JetBrains Mono`** (dimuat melalui `next/font/google` di `src/app/layout.tsx`).
- **Keterbatasan yang Diketahui:**
  - Pembatasan laju permintaan (*rate limit*) jalur sandbox publik dikelola berbasis query PostgreSQL/Supabase (`15` percobaan/sesi/jam, `20` percobaan/IP/jam, dan `100` percobaan/global/jam) untuk melindungi kuota Gemini API.
  - Integrasi pembayaran hanya mendukung **Midtrans Sandbox** (`MIDTRANS_IS_PRODUCTION=false`).
  - Seluruh skenario, produsen demo, dan dokumen sampel bersifat sintetis untuk keperluan demonstrasi.
