# PanenBukti v2 (TracePass AI+)

## 1. Identitas Proyek
Tech League 2026 GDGoC IPB, kategori Software Development. Tema: Human-AI Collaboration dan Digital Economy.

Aplikasi pra-audit internal untuk UMKM pangan: memeriksa dokumen batch sebelum dikirim ke pembeli B2B.

## 2. Fitur dan Empat Syarat Tema
| Syarat | Pemenuhan |
|---|---|
| Lebih dari teks | PDF Paspor, halaman QR, email, checkout Midtrans Sandbox, Telegram, log audit |
| Pemanggilan alat | Setiap langkah tercatat di `agent_activity_logs` |
| Dekomposisi tugas | 3 dokumen, pemindaian anomali, 6 aturan, berhenti untuk klarifikasi, terbit |
| Manusia sebagai penentu | Server menolak penerbitan tanpa 6/6 aturan lulus dan pernyataan tanggung jawab QA |

## 3. Teknologi dan Arsitektur
Next.js 16, React 19, TypeScript, Tailwind 4, Supabase, Gemini (`@google/genai`), Zod, pdf-lib, qrcode, Resend, Midtrans.

```
Dokumen -> [1 AI: ekstraksi, tidak dipercaya] -> [2 Aturan deterministik, tanpa LLM]
                                                        |
                                          persetujuan manusia (QA)
                                                        v
           [3 Integritas: allowlist + SHA-256] -> [4 Output: PDF, QR, email, pembayaran]
```

## 4. Prasyarat
Node.js 20.9 atau lebih baru, project Supabase, API key Gemini. Midtrans Sandbox, Resend, dan Telegram opsional.

## 5. Environment Variables
| Variabel | Keterangan |
|---|---|
| `NEXT_PUBLIC_APP_URL` | Origin publik aplikasi, dipakai untuk QR, email, canonical URL, sitemap, dan robots. Atur ke domain HTTPS publik saat build/deploy production. |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Akses publik Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Rahasia, hanya server |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Wajib untuk audit |
| `APP_PASSCODE` | Wajib di production |
| `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION` | Hanya Sandbox yang didukung |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Email (opsional) |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Notifikasi (opsional) |

## 6. Instalasi
1. `npm install`
2. Jalankan `supabase/migrations/0001_init_schema_rls.sql` di SQL Editor Supabase.
3. Salin `.env.example` ke `.env.local`, lalu isi.
4. `npm run generate:scenarios`
5. `npm run dev`
6. Untuk pembayaran, isi Payment Notification URL di Midtrans Sandbox dengan `https://<domain>/api/orders/webhook`.

## 7. Contoh Pakai
| Skenario | Yang diharapkan |
|---|---|
| Kopi Arabika Gayo | Tertahan sampai email pembeli dan cara penyimpanan diisi |
| Madu Multiflora | Tertahan; pakai "Ganti ke Berkas Revisi Valid" |
| Granola Tropis | Alergen belum dideklarasikan dan injeksi dikarantina; centang alergen dan tinjau peringatan |

### Halaman panduan publik
Beranda `/` hanya memberi ringkasan dan tautan ke panduan terpisah:
| Rute | Isi |
|---|---|
| `/alur` | Tahapan pemeriksaan dan persetujuan |
| `/dokumen` | Jenis dokumen, informasi yang diperiksa, format, dan batas unggahan |
| `/pemeriksaan` | Enam aturan pemeriksaan dan batas makna temuan |
| `/hasil` | Arti status batch dan langkah berikutnya |
| `/paspor` | Isi paspor publik dan cara verifikasi |
| `/faq` | Pertanyaan umum dan batas penggunaan |

## 8. Kredensial Demo
Username bebas, password sama dengan `APP_PASSCODE` (diberikan terpisah kepada juri). Halaman `/verify/<kode>` terbuka tanpa login. Seluruh data fiktif.

## 9. Lisensi, Batas Hukum, dan Deklarasi AI
Lisensi MIT. PanenBukti adalah alat pra-audit internal produsen, **bukan** sertifikasi resmi BPOM, PIRT, atau Halal/SIHALAL. Tanggung jawab keaslian dokumen dan keamanan pangan 100% pada penyetuju QA. Penggunaan AI dijelaskan di `docs/deklarasi-ai.md`.

Batasan: passcode bersama, bukan akun per pengguna. Belum ada pembatasan laju permintaan.
# penenbukti
