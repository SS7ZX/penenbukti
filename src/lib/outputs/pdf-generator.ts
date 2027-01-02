import "server-only";
import { PDFDocument, StandardFonts, rgb, type RGB } from "pdf-lib";
import type { buildPublicPassportPayload } from "../security/redact";
import { formatDateWIB } from "../utils/format-date";
import { qrBuffer } from "./qr-generator";
import { wrapTextLines } from "./text-wrap";

const toWinAnsiSafe = (t: string) => t.normalize("NFKD").replace(/[^\x20-\x7E]/g, "");

export async function generatePassportPdf(p: ReturnType<typeof buildPublicPassportPayload>, sha: string, appUrl: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  let page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const disclaimerLines = wrapTextLines(toWinAnsiSafe(p.legal_disclaimer), 495, (s) => font.widthOfTextAtSize(s, 8));
  const footerTopY = Math.max(60, 24 + disclaimerLines.length * 12);
  const contentBottomY = footerTopY + 20;
  let y = 750;
  const ensureSpace = (needed: number) => {
    if (y - needed < contentBottomY) {
      page = doc.addPage([595, 842]);
      y = 780;
    }
  };
  const line = (t: string, size = 10, f = font, color: RGB = rgb(0.1, 0.1, 0.1)) => {
    const rows = wrapTextLines(toWinAnsiSafe(t), 495, (s) => f.widthOfTextAtSize(s, size));
    if (rows.length === 0) {
      ensureSpace(size + 7);
      y -= size + 7;
      return;
    }
    for (const row of rows) {
      ensureSpace(size);
      page.drawText(row, { x: 50, y, size, font: f, color });
      y -= size + 4;
    }
    y -= 3;
  };
  page.drawRectangle({ x: 0, y: 782, width: 595, height: 60, color: rgb(0.086, 0.22, 0.2) });
  page.drawRectangle({ x: 0, y: 778, width: 595, height: 4, color: rgb(0.71, 0.33, 0.04) });
  page.drawText("PASPOR BATCH - PANENBUKTI (TRACEPASS AI+)", { x: 50, y: 806, size: 15, font: bold, color: rgb(1, 1, 1) });
  for (const [k, v] of [["Produk", p.product_name], ["Produsen", p.producer_name], ["Kode Batch", p.batch_code], ["Kode Lot", p.lot_code], ["Tanggal Produksi", p.production_date], ["Kedaluwarsa", p.expiry_date], ["Penyimpanan", p.storage_instructions]]) line(`${k}: ${v}`);
  const allergens = p.declared_allergens.join(", ").replaceAll("_", " ");
  line(allergens ? `PERINGATAN ALERGEN: ${allergens}` : "Tidak terdeteksi alergen mayor", 12, bold, allergens ? rgb(0.71, 0.33, 0.04) : rgb(0.02, 0.47, 0.34));
  y -= 8;
  for (const r of p.rules_summary) line(`[${r.status === "PASS" ? "LULUS" : "GAGAL"}] ${r.rule_label}`);
  line(`Disetujui oleh: ${p.qa_approver_name}, ${formatDateWIB(p.approved_at)} (WIB)`);
  line(`SHA-256: ${sha}`, 8);
  const url = `${appUrl}/verify/${p.public_code}`;
  const qr = await doc.embedPng(await qrBuffer(url));
  ensureSpace(165);
  page.drawImage(qr, { x: 50, y: y - 130, width: 130, height: 130 });
  y -= 145;
  line(url, 9);
  let disclaimerY = footerTopY;
  for (const row of disclaimerLines) {
    page.drawText(row, { x: 50, y: disclaimerY, size: 8, font, color: rgb(0.1, 0.1, 0.1) });
    disclaimerY -= 12;
  }
  return doc.save();
}
