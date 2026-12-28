import {
  ArrowDown,
  BadgeCheck,
  BookOpenCheck,
  ClipboardCheck,
  FileCheck2,
  FileSearch,
  FileText,
  Leaf,
  ShieldCheck,
  UserRoundCheck,
  Workflow,
} from "lucide-react";

export const guidePages = [
  { href: "/alur", label: "Alur", title: "Cara kerja", description: "Tahapan dari dokumen masuk sampai keputusan penerbitan.", icon: Workflow },
  { href: "/dokumen", label: "Dokumen", title: "Persiapan dokumen", description: "Berkas yang diperlukan, informasi yang diperiksa, dan batas unggahan.", icon: FileText },
  { href: "/pemeriksaan", label: "Pemeriksaan", title: "Enam pemeriksaan", description: "Apa yang ditinjau sistem dan batas makna setiap temuan.", icon: FileSearch },
  { href: "/hasil", label: "Hasil", title: "Memahami status", description: "Arti status batch dan langkah yang dapat dilakukan berikutnya.", icon: ClipboardCheck },
  { href: "/paspor", label: "Paspor", title: "Paspor digital", description: "Informasi publik, data yang tidak ditampilkan, PDF, dan tautan verifikasi.", icon: ShieldCheck },
  { href: "/faq", label: "FAQ", title: "Pertanyaan umum", description: "Jawaban tentang penggunaan, batas, dan tanggung jawab.", icon: BookOpenCheck },
];

export const workflowSteps = [
  {
    number: "01",
    title: "Unggah tiga dokumen",
    description: "Tambahkan satu nota bahan baku, satu log produksi, dan satu sertifikat pemasok untuk batch yang sama. Lengkapi juga email pembeli dan cara penyimpanan agar aturan kelengkapan lulus.",
    detail: "Pastikan kode lot, nama produk, dan tanggal yang relevan dapat dibaca pada berkas sumber.",
    icon: FileText,
  },
  {
    number: "02",
    title: "Mulai pemeriksaan",
    description: "Setelah berkas diterima, jalankan audit. AI membantu membaca data dan enam aturan menandai hal yang perlu ditinjau.",
    detail: "Proses dapat memerlukan sekitar satu sampai dua menit; waktu sebenarnya dapat berbeda menurut berkas dan layanan.",
    icon: FileSearch,
  },
  {
    number: "03",
    title: "Tinjau dan klarifikasi",
    description: "Periksa nilai yang terbaca dan pesan tiap temuan. Lengkapi data yang tidak terbaca atau unggah dokumen revisi bila diperlukan.",
    detail: "Setelah klarifikasi, audit dijalankan kembali. Jangan mengonfirmasi data yang belum dibandingkan dengan sumbernya.",
    icon: UserRoundCheck,
  },
  {
    number: "04",
    title: "Penanggung jawab mutu menyetujui",
    description: "Jika semua aturan lulus, penanggung jawab mutu meninjau ringkasan, menyatakan tanggung jawab, lalu menyetujui penerbitan.",
    detail: "Persetujuan manusia merupakan prasyarat penerbitan; hasil AI atau aturan saja tidak menerbitkan paspor.",
    icon: BadgeCheck,
  },
];

export const documents = [
  {
    icon: FileText,
    title: "Nota bahan baku",
    summary: "Sumber informasi pemasok dan bahan yang digunakan.",
    fields: ["Nama pemasok", "Nama bahan", "Kode lot", "Tanggal pembelian"],
  },
  {
    icon: ClipboardCheck,
    title: "Log produksi",
    summary: "Catatan batch produk yang dibuat.",
    fields: ["Nama produk", "Lot produksi", "Tanggal produksi dan kedaluwarsa", "Penyimpanan dan alergen"],
  },
  {
    icon: BadgeCheck,
    title: "Sertifikat pemasok",
    summary: "Bukti yang masa berlaku dan informasinya perlu ditinjau.",
    fields: ["Jenis sertifikat", "Nomor sertifikat", "Penerbit", "Tanggal berlaku"],
  },
];

export const checks = [
  {
    icon: FileCheck2,
    title: "Kelengkapan dan keterbacaan",
    description: "Menandai kolom penting yang kosong, buram, atau belum dapat diverifikasi.",
  },
  {
    icon: Workflow,
    title: "Kecocokan kode lot",
    description: "Membandingkan kode lot bahan pada nota dengan catatan produksi.",
  },
  {
    icon: BadgeCheck,
    title: "Masa berlaku sertifikat",
    description: "Memeriksa tanggal berlaku sertifikat terhadap tanggal produksi dan hari ini.",
  },
  {
    icon: ArrowDown,
    title: "Urutan tanggal",
    description: "Memeriksa urutan pembelian, produksi, dan kedaluwarsa.",
  },
  {
    icon: Leaf,
    title: "Deklarasi alergen",
    description: "Menandai alergen yang terdeteksi tetapi belum dicantumkan untuk ditinjau.",
  },
  {
    icon: ShieldCheck,
    title: "Keamanan isi dokumen",
    description: "Mengarantina instruksi mencurigakan agar tidak diperlakukan sebagai perintah.",
  },
];

export const resultStatuses = [
  {
    label: "Draf",
    title: "Dokumen diterima, audit belum dimulai",
    description: "Mulai audit dari halaman batch agar proses pembacaan dan pemeriksaan aturan berjalan.",
    tone: "neutral",
  },
  {
    label: "Sedang diaudit",
    title: "Dokumen sedang diproses",
    description: "Tunggu sampai pemeriksaan selesai. Proses dapat memerlukan sekitar satu sampai dua menit.",
    tone: "progress",
  },
  {
    label: "Perlu klarifikasi",
    title: "Tinjau temuan dan perbaiki informasi",
    description: "Lengkapi nilai yang tidak terbaca atau unggah dokumen revisi, lalu jalankan audit ulang.",
    tone: "warning",
  },
  {
    label: "Siap disetujui",
    title: "Semua enam aturan lulus",
    description: "Penanggung jawab mutu tetap harus memeriksa ringkasan dan menyatakan persetujuan.",
    tone: "success",
  },
  {
    label: "Terbit",
    title: "Paspor dapat dibagikan",
    description: "Buka atau unduh PDF paspor, lalu bagikan tautan atau QR halaman verifikasi.",
    tone: "published",
  },
  {
    label: "Gagal diproses",
    title: "Audit gagal diproses",
    description: "Kegagalan teknis bukan konfirmasi bahwa batch lulus atau gagal aturan. Tinjau pesan galat, lalu jalankan ulang audit dari halaman batch.",
    tone: "error",
  },
];

export const publicPassportFields = [
  "Nama produk dan produsen",
  "Kode lot, tanggal produksi, dan kedaluwarsa",
  "Cara penyimpanan dan informasi alergen",
  "Ringkasan masa berlaku sertifikat pemasok",
  "Ringkasan hasil enam aturan",
  "Nama dan tanggal persetujuan penanggung jawab mutu",
];

export const nonPublicPassportFields = [
  "Berkas asli dan nota mentah",
  "Harga beli bahan",
  "Email pembeli",
];

export const faqs = [
  {
    question: "Apakah PanenBukti menerbitkan sertifikasi resmi?",
    answer: "Tidak. PanenBukti membantu pra-audit dokumen internal. Layanan ini bukan sertifikasi BPOM, PIRT, Halal, atau jaminan keamanan pangan.",
  },
  {
    question: "Dokumen apa yang perlu disiapkan?",
    answer: "Satu nota bahan baku, satu log produksi, dan satu sertifikat pemasok untuk batch yang sama. Lihat panduan dokumen untuk kolom yang diperiksa.",
    href: "/dokumen",
    linkLabel: "Baca panduan dokumen",
  },
  {
    question: "Apakah hanya tiga dokumen yang diperlukan?",
    answer: "Tiga dokumen diperlukan untuk membuat batch. Agar aturan kelengkapan lulus, email pembeli dan cara penyimpanan juga perlu dilengkapi. Keduanya dapat diisi saat membuat draf atau saat klarifikasi. Cara penyimpanan tampil pada paspor publik jika diterbitkan; email pembeli tidak dicantumkan.",
    href: "/dokumen",
    linkLabel: "Lihat persiapan dokumen dan informasi batch",
  },
  {
    question: "Format dan ukuran berkas apa yang diterima?",
    answer: "PDF, JPG, PNG, atau WebP, maksimal 5 MB untuk setiap berkas.",
  },
  {
    question: "Apakah AI yang menentukan batch boleh diterbitkan?",
    answer: "Tidak. AI membantu membaca dokumen dan aturan menandai hal yang perlu diperiksa. Penanggung jawab manusia meninjau dan memutuskan persetujuan.",
  },
  {
    question: "Bagaimana jika hasil pembacaan salah atau ada data yang kurang?",
    answer: "Periksa temuan dan nilai yang terbaca. Lengkapi informasi setelah memeriksa sumbernya atau unggah berkas revisi, lalu jalankan audit kembali.",
  },
  {
    question: "Apa yang terjadi jika ada aturan yang belum lulus?",
    answer: "Batch meminta klarifikasi, bukan langsung diterbitkan. Penerbitan menunggu semua aturan lulus dan persetujuan penanggung jawab mutu.",
    href: "/hasil",
    linkLabel: "Pelajari arti status batch",
  },
  {
    question: "Informasi apa yang terlihat oleh pembeli?",
    answer: "Halaman verifikasi menampilkan ringkasan produk, lot, tanggal, penyimpanan, alergen, ringkasan sertifikat, hasil aturan, dan informasi persetujuan.",
    href: "/paspor",
    linkLabel: "Lihat rincian paspor publik",
  },
  {
    question: "Apakah berkas sumber dan harga beli ikut dibagikan?",
    answer: "Berkas asli, nota mentah, harga beli, dan email pembeli tidak dicantumkan pada paspor publik. Hal ini tidak menjelaskan kebijakan penyimpanan atau penghapusan data.",
  },
  {
    question: "Berapa lama pemeriksaan berlangsung?",
    answer: "Pemeriksaan dapat memerlukan sekitar satu sampai dua menit. Waktu sebenarnya dapat berbeda menurut berkas dan layanan yang digunakan.",
  },
  {
    question: "Siapa yang dapat melihat dokumen organisasi?",
    answer: "Anggota bekerja dalam organisasi aktif sesuai perannya. Unggah hanya dokumen yang organisasi Anda berhak proses dan tinjau kebijakan penyimpanan yang berlaku.",
  },
];
