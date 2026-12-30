import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { handle, HttpError, jsonBody, must, ok, uuid } from "@/lib/api/http";
import { randomCode } from "@/lib/api/batch-service";
import { logger, runRules } from "@/lib/ai/agent-orchestrator";
import { buildPublicPassportPayload } from "@/lib/security/redact";
import { sha256 } from "@/lib/security/sha256";
import { generatePassportPdf } from "@/lib/outputs/pdf-generator";
import { qrDataUrl } from "@/lib/outputs/qr-generator";
import { offerEmail, sendEmail } from "@/lib/outputs/email-resend";
import { findAllergens } from "@/lib/rules/allergen-dictionary";
import { assertTransition } from "@/lib/rules/state-machine";
import { appUrl } from "@/lib/config/env";
import { logError } from "@/lib/utils/logger";
import { resolveBatchAccess } from "@/lib/auth/session";
import { canPerform } from "@/lib/auth/permissions";
import { recordSecurityAudit } from "@/lib/auth/audit-log";

const Body = z.object({ qa_approver_name: z.string().trim().min(1).max(100), declaration_accepted: z.literal(true) });

export const maxDuration = 60;
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const id = uuid((await ctx.params).id);
    const access = await resolveBatchAccess(id);
    if (access.role === "super_admin") {
      throw new HttpError(403, "FORBIDDEN", "Admin platform tidak diizinkan mengesahkan batch milik UMKM.");
    }
    if (!canPerform(access.role, "batch:approve", {
      allowOwnerSelfApprove: access.allowOwnerSelfApprove, isSandbox: access.isSandbox,
    }).allowed) {
      const reason = access.role === "operator"
        ? "Ditolak oleh prinsip Segregation of Duties — hanya QA Approver yang berhak mengesahkan."
        : "Aktifkan mode usaha mikro (self-approve) di Pengaturan Organisasi terlebih dahulu.";
      if (access.role === "operator" || access.role === "org_owner") {
        await recordSecurityAudit({
          orgId: access.authContext?.activeMembership?.org_id,
          actorUserId: access.authContext?.user.id,
          actorRole: access.role,
          action: "APPROVAL_BLOCKED_SOD",
          targetType: "batch",
          targetId: id,
        });
      }
      throw new HttpError(403, "SEGREGATION_OF_DUTIES", reason);
    }
    const db = createServiceClient();
    const batch = must(await db.from("batches").select("*").eq("id", id).maybeSingle());
    if (batch.status !== "READY_FOR_APPROVAL") throw new HttpError(409, "Batch belum siap disetujui.");
    const body = Body.parse(await jsonBody(req));
    const check = await runRules(id);
    if (!check.canApprove) {
      must(await db.from("batches").update({ status: "BLOCKED_NEEDS_CLARIFICATION" }).eq("id", id).select("id"));
      throw new HttpError(409, "Validasi ulang gagal. Lengkapi klarifikasi.");
    }
    const docs = must(await db.from("batch_documents").select("doc_type,extracted_json").eq("batch_id", id).eq("is_active", true));
    const get = (t: string) => docs.find((d) => d.doc_type === t)!.extracted_json;
    const log = get("PRODUCTION_LOG"), cert = get("SUPPLIER_CERTIFICATE");
    const publicCode = `PB-${new Date().getFullYear()}-${randomCode()}`, approvedAt = new Date().toISOString();
    const allergens = findAllergens([...(log.declared_label_allergens ?? []), ...batch.declared_allergens].join(", "));
    const payload = buildPublicPassportPayload({
      public_code: publicCode, batch_code: batch.batch_code, product_name: log.product_name, producer_name: batch.producer_name,
      lot_code: log.batch_lot_ref, production_date: log.production_date, expiry_date: log.expiry_date, storage_instructions: batch.storage_instructions,
      certificate: cert, declared_allergens: allergens, findings: check.findings, security_injection_neutralized: batch.injection_detected,
      qa_approver_name: body.qa_approver_name, approved_at: approvedAt,
    });
    const hash = sha256(payload);
    const approvedRole = access.isSandbox
      ? "sandbox_demo_approver"
      : access.role === "org_owner"
        ? "org_owner"
        : "qa_approver";
    const selfApproved = !access.isSandbox && access.role === "org_owner";
    assertTransition(batch.status, "PUBLISHED");
    const inserted = await db.from("published_passports").insert({
      batch_id: id,
      org_id: access.authContext?.activeMembership?.org_id ?? null,
      public_code: publicCode,
      canonical_payload: payload,
      payload_sha256: hash,
      qa_approver_name: body.qa_approver_name,
      declared_allergens: allergens,
      rules_passed_count: 6,
      approved_at: approvedAt,
      approved_by: access.authContext?.user.id ?? null,
      approved_role: approvedRole,
      self_approved_by_owner: selfApproved,
      is_sandbox: access.isSandbox,
    });
    if (inserted.error) throw new HttpError(409, "Paspor gagal diterbitkan atau sudah terbit.");
    must(await db.from("batches").update({
      status: "PUBLISHED",
      qa_approver_name: body.qa_approver_name,
      declaration_accepted: true,
      approved_by: access.authContext?.user.id ?? null,
      approved_role: approvedRole,
      self_approved_by_owner: selfApproved,
    }).eq("id", id).select("id"));
    await recordSecurityAudit({
      orgId: access.authContext?.activeMembership?.org_id,
      actorUserId: access.authContext?.user.id,
      actorRole: access.role,
      action: selfApproved ? "SELF_APPROVED_BY_OWNER" : "BATCH_APPROVED",
      targetType: "batch",
      targetId: id,
      metadata: { approved_role: approvedRole, is_sandbox: access.isSandbox },
    });

    // The passport is already published: a failed side effect must not report the approval as failed.
    try {
      const run = await logger(db, id), base = appUrl();
      await run("generate_passport_pdf", "Membuat PDF Paspor Batch", async () => {
        const pdf = await generatePassportPdf(payload, hash, base);
        const path = `${publicCode}.pdf`;
        const up = await db.storage.from("passport-pdfs").upload(path, pdf, { contentType: "application/pdf" });
        if (up.error) throw new Error(up.error.message);
        try {
          const { error } = await db.from("published_passports").update({ pdf_storage_path: path }).eq("public_code", publicCode);
          if (error) logError("passport-pdf-path-update", new Error(error.message));
        } catch (e) {
          logError("passport-pdf-path-update", e);
        }
      });
      await run("publish_qr_snapshot", "Menerbitkan halaman verifikasi QR", () => qrDataUrl(`${base}/verify/${publicCode}`));
      if (batch.buyer_email) {
        const buyerEmail = batch.buyer_email;
        await run("send_buyer_email", "Menyiapkan email penawaran", async () => {
          const mail = await sendEmail(
            buyerEmail,
            `Paspor batch ${payload.product_name}`,
            offerEmail(payload.product_name, `${base}/verify/${publicCode}`, `${base}/api/verify/${publicCode}/pdf`),
          );
          try {
            const { error } = await db.from("published_passports").update({ email_delivery_status: mail.status }).eq("public_code", publicCode);
            if (error) logError("passport-email-status-update", new Error(error.message));
          } catch (e) {
            logError("passport-email-status-update", e);
          }
        });
      }
    } catch (e) { logError("publish-side-effects", e); }
    return ok({ public_code: publicCode });
  });
}
