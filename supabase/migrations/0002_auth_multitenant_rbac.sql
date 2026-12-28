begin;

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
set local search_path = public, extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  is_platform_admin boolean not null default false,
  active_org_id uuid null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  business_category text not null default 'Pangan Olahan Lokal',
  plan_tier text not null default 'FREE' check (plan_tier in ('FREE', 'PRO', 'COOPERATIVE')),
  monthly_batch_quota int not null default 5 check (monthly_batch_quota >= 1),
  allow_owner_self_approve boolean not null default false,
  status text not null default 'ACTIVE' check (status in ('ACTIVE', 'SUSPENDED')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_active_org_id_fkey'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_active_org_id_fkey
      foreign key (active_org_id) references public.organizations(id) on delete set null;
  end if;
end
$$;

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('org_owner', 'qa_approver', 'operator')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, user_id)
);

create table if not exists public.security_audit_logs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid null references public.organizations(id) on delete set null,
  actor_user_id uuid null references public.profiles(id) on delete set null,
  actor_role text not null check (actor_role in ('super_admin', 'org_owner', 'qa_approver', 'operator', 'sandbox_guest', 'system')),
  action text not null,
  target_type text not null,
  target_id text null,
  ip_hash text null,
  metadata_sanitized jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.batches
  add column if not exists org_id uuid null references public.organizations(id) on delete set null,
  add column if not exists is_sandbox boolean not null default false,
  add column if not exists sandbox_session_id text null,
  add column if not exists created_by uuid null references public.profiles(id) on delete set null,
  add column if not exists approved_by uuid null references public.profiles(id) on delete set null,
  add column if not exists approved_role text null,
  add column if not exists self_approved_by_owner boolean not null default false;

update public.batches
set is_sandbox = true, sandbox_session_id = 'legacy-seed'
where org_id is null and (is_sandbox is distinct from true or sandbox_session_id is null);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'batches_tenant_or_sandbox_check'
      and conrelid = 'public.batches'::regclass
  ) then
    alter table public.batches
      add constraint batches_tenant_or_sandbox_check
      check (
        (is_sandbox = true and sandbox_session_id is not null)
        or (is_sandbox = false and org_id is not null)
      );
  end if;
end
$$;

alter table public.batch_documents
  add column if not exists org_id uuid null references public.organizations(id) on delete set null,
  add column if not exists uploaded_by uuid null references public.profiles(id) on delete set null;

update public.batch_documents d
set org_id = b.org_id
from public.batches b
where d.batch_id = b.id and d.org_id is distinct from b.org_id;

alter table public.agent_activity_logs
  add column if not exists org_id uuid null references public.organizations(id) on delete set null,
  add column if not exists actor_user_id uuid null references public.profiles(id) on delete set null;

update public.agent_activity_logs l
set org_id = b.org_id
from public.batches b
where l.batch_id = b.id and l.org_id is distinct from b.org_id;

alter table public.compliance_findings
  add column if not exists org_id uuid null references public.organizations(id) on delete set null;

update public.compliance_findings f
set org_id = b.org_id
from public.batches b
where f.batch_id = b.id and f.org_id is distinct from b.org_id;

alter table public.published_passports
  add column if not exists org_id uuid null references public.organizations(id) on delete set null,
  add column if not exists approved_by uuid null references public.profiles(id) on delete set null,
  add column if not exists approved_role text null,
  add column if not exists self_approved_by_owner boolean not null default false,
  add column if not exists is_sandbox boolean not null default false;

update public.published_passports p
set org_id = b.org_id, is_sandbox = b.is_sandbox
from public.batches b
where p.batch_id = b.id
  and (p.org_id is distinct from b.org_id or p.is_sandbox is distinct from b.is_sandbox);

alter table public.sample_orders
  add column if not exists org_id uuid null references public.organizations(id) on delete set null,
  add column if not exists order_lookup_token_hash text,
  add column if not exists fulfillment_status text not null default 'UNFULFILLED',
  add column if not exists tracking_number text null,
  add column if not exists updated_by uuid null references public.profiles(id) on delete set null;

update public.sample_orders o
set org_id = p.org_id
from public.published_passports p
where o.passport_id = p.id and o.org_id is distinct from p.org_id;

update public.sample_orders
set order_lookup_token_hash = encode(digest(convert_to(gen_random_uuid()::text, 'UTF8'), 'sha256'), 'hex')
where order_lookup_token_hash is null;

alter table public.sample_orders
  alter column order_lookup_token_hash set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'sample_orders_fulfillment_status_check'
      and conrelid = 'public.sample_orders'::regclass
  ) then
    alter table public.sample_orders
      add constraint sample_orders_fulfillment_status_check
      check (fulfillment_status in ('UNFULFILLED', 'PREPARING', 'SHIPPED', 'DELIVERED'));
  end if;
end
$$;

create index if not exists batches_org_created_at_idx on public.batches (org_id, created_at desc);
create index if not exists batches_sandbox_session_id_idx on public.batches (sandbox_session_id);
create index if not exists organization_members_user_org_active_idx
  on public.organization_members (user_id, org_id) where is_active;
create index if not exists security_audit_logs_org_created_at_idx
  on public.security_audit_logs (org_id, created_at desc);
create index if not exists sample_orders_org_created_at_idx
  on public.sample_orders (org_id, created_at desc);

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, is_platform_admin)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(nullif(split_part(new.email, '@', 1), ''), 'Pengguna'),
    false
  )
  on conflict (id) do update
    set email = excluded.email, updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid()) and p.is_platform_admin = true
  );
$$;

create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.org_id = target_org_id
      and m.user_id = (select auth.uid())
      and m.is_active = true
  );
$$;

create or replace function public.has_org_role(target_org_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.org_id = target_org_id
      and m.user_id = (select auth.uid())
      and m.is_active = true
      and m.role = any (allowed_roles)
  );
$$;

revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.is_platform_admin() from public, anon, authenticated;
revoke all on function public.is_org_member(uuid) from public, anon, authenticated;
revoke all on function public.has_org_role(uuid, text[]) from public, anon, authenticated;
grant execute on function public.is_platform_admin() to authenticated;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.has_org_role(uuid, text[]) to authenticated;

create or replace function public.guard_passport()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' or to_jsonb(new) is distinct from to_jsonb(old) then
    raise exception 'published_passports is immutable';
  end if;
  return new;
end;
$$;

drop trigger if exists passport_immutable on public.published_passports;
create trigger passport_immutable
before update or delete on public.published_passports
for each row execute function public.guard_passport();

create or replace function public.prevent_security_audit_log_mutation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'security_audit_logs is append-only';
end;
$$;

revoke all on function public.guard_passport() from public, anon, authenticated;
revoke all on function public.prevent_security_audit_log_mutation() from public, anon, authenticated;

drop trigger if exists security_audit_logs_append_only on public.security_audit_logs;
create trigger security_audit_logs_append_only
before update or delete on public.security_audit_logs
for each row execute function public.prevent_security_audit_log_mutation();

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.security_audit_logs enable row level security;
alter table public.batches enable row level security;
alter table public.batch_documents enable row level security;
alter table public.agent_activity_logs enable row level security;
alter table public.compliance_findings enable row level security;
alter table public.published_passports enable row level security;
alter table public.sample_orders enable row level security;

drop policy if exists profiles_read_self_or_shared_org on public.profiles;
create policy profiles_read_self_or_shared_org on public.profiles
for select to authenticated
using (
  id = (select auth.uid())
  or exists (
    select 1
    from public.organization_members viewer
    join public.organization_members subject on subject.org_id = viewer.org_id
    where viewer.user_id = (select auth.uid())
      and viewer.is_active = true
      and subject.user_id = profiles.id
      and subject.is_active = true
  )
);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (
  id = (select auth.uid())
  and (active_org_id is null or public.is_org_member(active_org_id))
);

drop policy if exists organizations_read_member on public.organizations;
create policy organizations_read_member on public.organizations
for select to authenticated
using (public.is_org_member(id));

drop policy if exists organization_members_read_roster on public.organization_members;
create policy organization_members_read_roster on public.organization_members
for select to authenticated
using (public.is_org_member(org_id));

drop policy if exists batches_read_org on public.batches;
create policy batches_read_org on public.batches
for select to authenticated
using (org_id is not null and public.is_org_member(org_id));

drop policy if exists batch_documents_read_org on public.batch_documents;
create policy batch_documents_read_org on public.batch_documents
for select to authenticated
using (
  org_id is not null
  and public.is_org_member(org_id)
  and not public.is_platform_admin()
);

drop policy if exists agent_activity_logs_read_org on public.agent_activity_logs;
create policy agent_activity_logs_read_org on public.agent_activity_logs
for select to authenticated
using (org_id is not null and public.is_org_member(org_id));

drop policy if exists compliance_findings_read_org on public.compliance_findings;
create policy compliance_findings_read_org on public.compliance_findings
for select to authenticated
using (org_id is not null and public.is_org_member(org_id));

drop policy if exists public_read on public.published_passports;
drop policy if exists published_passports_public_read on public.published_passports;
create policy published_passports_public_read on public.published_passports
for select to anon, authenticated
using (true);

drop policy if exists sample_orders_read_org on public.sample_orders;
create policy sample_orders_read_org on public.sample_orders
for select to authenticated
using (
  org_id is not null
  and public.is_org_member(org_id)
  and not public.is_platform_admin()
);

revoke all on table public.profiles, public.organizations, public.organization_members,
  public.security_audit_logs, public.batches, public.batch_documents,
  public.agent_activity_logs, public.compliance_findings, public.published_passports,
  public.sample_orders from anon, authenticated;

grant select (id, email, full_name, active_org_id, created_at, updated_at)
  on public.profiles to authenticated;
grant update (full_name, active_org_id) on public.profiles to authenticated;
grant select on public.organizations, public.organization_members to authenticated;
grant select on public.batches, public.batch_documents, public.agent_activity_logs,
  public.compliance_findings, public.sample_orders to authenticated;
grant select (
  id, batch_id, public_code, canonical_payload, payload_sha256, qa_approver_name,
  declared_allergens, rules_passed_count, approved_at, email_delivery_status, created_at,
  is_sandbox, self_approved_by_owner, org_id
) on public.published_passports to anon, authenticated;
grant all on table public.profiles, public.organizations, public.organization_members,
  public.batches, public.batch_documents, public.agent_activity_logs,
  public.compliance_findings, public.published_passports, public.sample_orders
  to service_role;
grant select, insert on public.security_audit_logs to service_role;

commit;