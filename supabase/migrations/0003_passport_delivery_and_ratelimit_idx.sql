begin;

create or replace function public.guard_passport()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE'
     or (to_jsonb(new) - 'pdf_storage_path' - 'email_delivery_status')
        is distinct from (to_jsonb(old) - 'pdf_storage_path' - 'email_delivery_status') then
    raise exception 'published_passports is immutable';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_passport() from public, anon, authenticated;

create index if not exists security_audit_logs_action_ip_created_at_idx
  on public.security_audit_logs (action, ip_hash, created_at desc);

commit;
