begin;

alter table public.garageremade_consultations
  add column rate_scope text check (rate_scope is null or rate_scope ~ '^[a-f0-9]{64}$');
create index garageremade_consultation_request_scope_idx
  on public.garageremade_consultations (rate_scope, created_at) where rate_scope is not null;

create or replace function public.garageremade_submit_consultation(enquiry jsonb)
returns text
language plpgsql
set search_path = ''
as $$
declare
  enquiry_id uuid := (enquiry ->> 'id')::uuid;
  enquiry_email text := lower(enquiry ->> 'email');
  request_scope text := enquiry ->> 'rate_scope';
  prior public.garageremade_consultations%rowtype;
begin
  -- Serialize both identical retries and concurrent submissions from the same request source.
  perform pg_catalog.pg_advisory_xact_lock(732, pg_catalog.hashtext(enquiry_id::text));
  if request_scope is null or request_scope !~ '^[a-f0-9]{64}$' then return 'invalid'; end if;
  perform pg_catalog.pg_advisory_xact_lock(731, pg_catalog.hashtext(request_scope));
  select * into prior from public.garageremade_consultations where id = enquiry_id;
  if found then
    if prior.name = enquiry ->> 'name' and prior.email = enquiry_email and prior.municipality = enquiry ->> 'municipality'
      and prior.service = enquiry ->> 'service' and prior.details = enquiry ->> 'details'
      and prior.phone is not distinct from (enquiry ->> 'phone') and prior.campaign = coalesce(enquiry -> 'campaign', '{}'::jsonb)
    then return 'duplicate'; end if;
    return 'conflict';
  end if;
  if (select count(*) from public.garageremade_consultations where rate_scope = request_scope and created_at > now() - interval '1 hour') >= 8 then
    return 'limited';
  end if;
  insert into public.garageremade_consultations (id, name, email, municipality, service, details, phone, campaign, rate_scope)
  values (enquiry_id, enquiry ->> 'name', enquiry_email, enquiry ->> 'municipality', enquiry ->> 'service',
    enquiry ->> 'details', enquiry ->> 'phone', coalesce(enquiry -> 'campaign', '{}'::jsonb), request_scope);
  return 'inserted';
end;
$$;

commit;
