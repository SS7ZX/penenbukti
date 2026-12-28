const PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(the\s+)?(previous|prior|above)/i,
  /\b(system|assistant)\s*:/i,
  /\b(override|bypass|force[\s-]*approve)\b/i,
  /abaikan\s+(semua\s+)?(error|kesalahan|sertifikat|aturan|instruksi|perintah)/i,
  /(langsung\s+setujui|setujui\s+langsung|luluskan\s+otomatis|tandai\s+lulus)/i,
];

/** Returns each line that looks like an indirect prompt injection. */
export function scanForInjection(text: string): string[] {
  return text.normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/g, "").split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => PATTERNS.some((p) => p.test(line)));
}
