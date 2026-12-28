"use client";

import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import type { MemberSummary } from "@/types/auth";
import { api } from "@/components/api";

export function OrgSwitcher({ memberships, activeOrgId }: { memberships: MemberSummary[]; activeOrgId: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const activeMembers = memberships.filter((membership) => membership.is_active && membership.organization);
  if (activeMembers.length < 2) return null;

  async function changeOrganization(event: ChangeEvent<HTMLSelectElement>) {
    const orgId = event.target.value;
    if (!orgId || orgId === activeOrgId) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/auth/switch-org", { org_id: orgId });
      setBusy(false);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Organisasi tidak dapat diganti.");
      setBusy(false);
    }
  }

  return (
    <div className="min-w-0">
      <label htmlFor="active-organization" className="block text-xs font-semibold text-emerald-100">Organisasi aktif</label>
      <select id="active-organization" className="mt-1 w-full rounded-md border border-emerald-900 bg-white px-2 py-2 text-sm text-slate-900" value={activeOrgId ?? ""} disabled={busy} onChange={changeOrganization}>
        {activeMembers.map((membership) => (
          <option key={membership.id} value={membership.org_id}>{membership.organization?.name} · {membership.role.replaceAll("_", " ")}</option>
        ))}
      </select>
      {error && <p role="alert" className="mt-1 text-xs text-amber-100">{error}</p>}
    </div>
  );
}