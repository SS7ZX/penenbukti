create table batches (
  id uuid primary key default gen_random_uuid(), batch_code text unique not null, product_name text not null, producer_name text not null,
  scenario_key text check (scenario_key in ('s1','s2','s3')),
  status text not null default 'DRAFT' check (status in ('DRAFT','INGESTING','BLOCKED_NEEDS_CLARIFICATION','READY_FOR_APPROVAL','PUBLISHED','SAMPLE_ORDERED','FAILED_SYSTEM')),
  buyer_email text, storage_instructions text, declared_allergens text[] not null default '{}', qa_approver_name text,
  declaration_accepted boolean not null default false, security_alert_acknowledged boolean not null default false,
  injection_detected boolean not null default false, quarantined_snippets jsonb not null default '[]', error_message text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table batch_documents (
  id uuid primary key default gen_random_uuid(), batch_id uuid not null references batches on delete cascade,
  doc_type text not null check (doc_type in ('RAW_MATERIAL_RECEIPT','PRODUCTION_LOG','SUPPLIER_CERTIFICATE')),
  original_filename text not null, storage_path text not null, mime_type text not null,
  file_size_bytes int not null check (file_size_bytes between 1 and 5242880),
  visual_quality_status text not null default 'PENDING' check (visual_quality_status in ('PENDING','CLEAR','UNREADABLE_BLUR','LOW_CONTRAST')),
  visual_notes text, extracted_json jsonb, is_active boolean not null default true, revision_number int not null default 1,
  created_at timestamptz not null default now());
create table agent_activity_logs (
  id uuid primary key default gen_random_uuid(), batch_id uuid not null references batches on delete cascade,
  tool_name text not null, step_order int not null, status text not null check (status in ('RUNNING','SUCCESS','WARNING','BLOCKED','ERROR')),
  duration_ms int not null default 0, summary text not null, metadata jsonb not null default '{}',
  anomaly_flag boolean not null default false, created_at timestamptz not null default now());
create table compliance_findings (
  id uuid primary key default gen_random_uuid(), batch_id uuid not null references batches on delete cascade,
  rule_code text not null, rule_label text not null, status text not null check (status in ('PASS','FAIL','QUARANTINED')),
  severity text not null check (severity in ('INFO','WARNING','CRITICAL')), message text not null, field_ref text,
  resolution_status text not null default 'OPEN' check (resolution_status in ('OPEN','RESOLVED','ACKNOWLEDGED')),
  evaluated_at timestamptz not null default now());
create table published_passports (
  id uuid primary key default gen_random_uuid(), batch_id uuid unique not null references batches on delete restrict,
  public_code text unique not null check (public_code ~ '^[A-Z0-9-]+$'), canonical_payload jsonb not null,
  payload_sha256 text not null check (payload_sha256 ~ '^[0-9a-f]{64}$'), pdf_storage_path text, qa_approver_name text not null,
  declared_allergens text[] not null default '{}', rules_passed_count int not null check (rules_passed_count = 6),
  approved_at timestamptz not null, email_delivery_status text not null default 'SKIPPED' check (email_delivery_status in ('SENT','FALLBACK_TELEGRAM','PREVIEW_LOGGED','SKIPPED')),
  created_at timestamptz not null default now());
create table sample_orders (
  id uuid primary key default gen_random_uuid(), passport_id uuid not null references published_passports on delete restrict,
  public_code text not null, order_id text unique not null, buyer_name text not null, buyer_company text not null, buyer_email text not null,
  quantity_packs int not null default 1 check (quantity_packs > 0), gross_amount int not null check (gross_amount > 0),
  payment_status text not null default 'PENDING' check (payment_status in ('PENDING','PAID','EXPIRED','FAILED')),
  snap_token text, redirect_url text, payment_type text, telegram_notified boolean not null default false,
  email_notified boolean not null default false, paid_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());

create index on batches (created_at desc);
create index on batch_documents (batch_id);
create index on agent_activity_logs (batch_id, step_order);
create index on compliance_findings (batch_id);
create index on sample_orders (public_code);

create function guard_passport() returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' or (to_jsonb(new) - 'pdf_storage_path' - 'email_delivery_status')
     is distinct from (to_jsonb(old) - 'pdf_storage_path' - 'email_delivery_status') then
    raise exception 'published_passports is immutable';
  end if;
  return new;
end $$;
create trigger passport_immutable before update or delete on published_passports for each row execute function guard_passport();

alter table batches enable row level security;
alter table batch_documents enable row level security;
alter table agent_activity_logs enable row level security;
alter table compliance_findings enable row level security;
alter table published_passports enable row level security;
alter table sample_orders enable row level security;
create policy public_read on published_passports for select to anon using (true);

insert into storage.buckets (id, name, public) values ('batch-documents','batch-documents',false), ('passport-pdfs','passport-pdfs',false) on conflict (id) do nothing;
