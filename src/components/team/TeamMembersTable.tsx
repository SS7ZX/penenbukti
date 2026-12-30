"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api } from "@/components/api";
import type { OrgRole } from "@/types/auth";

interface MemberRow {
  id: string;
  user_id: string;
  role: OrgRole;
  is_active: boolean;
  profiles: { email: string; full_name: string } | null;
}

const ROLE_LABELS: Record<OrgRole, string> = {
  org_owner: "Pemilik",
  qa_approver: "Penyetuju QA",
  operator: "Operator",
};

export function TeamMembersTable({ canManage }: { canManage: boolean }) {
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadMembers() {
    setLoading(true);
    try {
      setMembers(await api<MemberRow[]>("/api/org/members"));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Daftar anggota tidak dapat dimuat.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    api<MemberRow[]>("/api/org/members")
      .then((data) => { if (!cancelled) setMembers(data); })
      .catch((cause: unknown) => { if (!cancelled) setError(cause instanceof Error ? cause.message : "Daftar anggota tidak dapat dimuat."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  async function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusyId("new");
    setError("");
    setNotice("");
    try {
      await api("/api/org/members", {
        full_name: String(form.get("full_name") ?? ""),
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? "") || undefined,
        role: String(form.get("role") ?? "operator"),
      });
      formElement.reset();
      setNotice("Anggota berhasil ditambahkan atau diperbarui.");
      await loadMembers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Anggota tidak dapat ditambahkan.");
    } finally {
      setBusyId(null);
    }
  }

  async function updateMember(member: MemberRow, update: { role?: OrgRole; is_active?: boolean }) {
    setBusyId(member.id);
    setError("");
    setNotice("");
    try {
      await api(`/api/org/members/${member.id}`, update, "PATCH");
      setNotice("Keanggotaan berhasil diperbarui.");
      await loadMembers();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Perubahan keanggotaan gagal.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel" aria-labelledby="team-heading">
        <h2 id="team-heading" className="text-xl font-bold text-brand">Anggota organisasi</h2>
        <p className="mt-1 text-sm text-slate-600">Peran menentukan tindakan yang tersedia. Pemilik aktif terakhir tidak dapat dinonaktifkan.</p>
        {error && <p className="mt-3 rounded bg-red-50 p-3 text-sm text-crit" role="alert">{error}</p>}
        {notice && <p className="mt-3 rounded bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{notice}</p>}
        {loading && <p className="mt-3 text-sm" role="status">Memuat anggota...</p>}
        {!loading && !error && members.length === 0 && <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">Belum ada anggota yang dapat ditampilkan.</p>}
        {members.length > 0 && (
          <div className="mt-4 space-y-3">
            {members.map((member) => (
              <article key={member.id} className="grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-[minmax(12rem,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="font-semibold">{member.profiles?.full_name ?? "Nama belum tersedia"}</p>
                  <p className="text-sm text-slate-600">{member.profiles?.email ?? member.user_id}</p>
                  <p className={`mt-1 text-xs font-semibold ${member.is_active ? "text-emerald-800" : "text-slate-500"}`}>{member.is_active ? "Aktif" : "Nonaktif"}</p>
                </div>
                <div className="grid gap-2 sm:flex sm:items-end">
                  <label className="text-xs font-semibold">
                    Peran
                    <select className="field mt-1" value={member.role} disabled={!canManage || busyId === member.id} onChange={(event) => void updateMember(member, { role: event.target.value as OrgRole })}>
                      {Object.entries(ROLE_LABELS).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                    </select>
                  </label>
                  {canManage && <button className="btn-alt self-end" type="button" disabled={busyId === member.id} onClick={() => void updateMember(member, { is_active: !member.is_active })}>{member.is_active ? "Nonaktifkan" : "Aktifkan"}</button>}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      {canManage && (
        <section className="panel" aria-labelledby="invite-heading">
          <h2 id="invite-heading" className="text-xl font-bold text-brand">Tambah anggota</h2>
          <p className="mt-1 text-sm text-slate-600">Untuk akun baru, berikan kata sandi awal secara langsung dan bagikan dengan aman.</p>
          <form onSubmit={addMember} className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="member-name" className="font-semibold">Nama</label><input id="member-name" className="field" name="full_name" required maxLength={100} /></div>
            <div><label htmlFor="member-email" className="font-semibold">Email</label><input id="member-email" className="field" name="email" type="email" required maxLength={254} /></div>
            <div><label htmlFor="member-password" className="font-semibold">Kata sandi awal (akun baru)</label><input id="member-password" className="field" name="password" type="password" minLength={8} maxLength={128} autoComplete="new-password" /></div>
            <div><label htmlFor="member-role" className="font-semibold">Peran</label><select id="member-role" className="field" name="role" defaultValue="operator">{Object.entries(ROLE_LABELS).map(([role, label]) => <option key={role} value={role}>{label}</option>)}</select></div>
            <div className="sm:col-span-2"><button className="btn" type="submit" disabled={busyId === "new"}>{busyId === "new" ? "Menyimpan..." : "Tambah ke organisasi"}</button></div>
          </form>
        </section>
      )}
    </div>
  );
}