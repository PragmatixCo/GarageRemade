begin;

alter table public.garageremade_consultations
  add column notification_attempts integer not null default 0,
  add column notification_next_attempt_at timestamptz,
  add column notification_claim_token uuid,
  add column notification_message_id uuid,
  add column notification_error text;

create index garageremade_consultation_notification_queue
  on public.garageremade_consultations (notification_next_attempt_at, id)
  where notification_status = 'pending';

grant update (notification_attempts, notification_next_attempt_at, notification_claim_token,
  notification_message_id, notification_error) on public.garageremade_consultations to service_role;

create or replace function public.garageremade_submit_consultation(enquiry jsonb)
returns text language plpgsql set search_path = '' as $$
declare
  enquiry_id uuid := (enquiry ->> 'id')::uuid;
  enquiry_email text := lower(enquiry ->> 'email');
  request_scope text := enquiry ->> 'rate_scope';
  previous_scope text := enquiry ->> 'previous_rate_scope';
  prior public.garageremade_consultations%rowtype;
begin
  perform pg_catalog.pg_advisory_xact_lock(732, pg_catalog.hashtext(enquiry_id::text));
  if request_scope is null or request_scope !~ '^[a-f0-9]{64}$' then return 'invalid'; end if;
  if previous_scope is not null then
    if previous_scope !~ '^[a-f0-9]{64}$' then return 'invalid'; end if;
    perform pg_catalog.pg_advisory_xact_lock(731, pg_catalog.hashtext(previous_scope));
  end if;
  perform pg_catalog.pg_advisory_xact_lock(731, pg_catalog.hashtext(request_scope));
  select * into prior from public.garageremade_consultations where id = enquiry_id;
  if found then
    if prior.name = enquiry ->> 'name' and prior.email = enquiry_email and prior.municipality = enquiry ->> 'municipality'
      and prior.service = enquiry ->> 'service' and prior.details = enquiry ->> 'details'
      and prior.phone is not distinct from (enquiry ->> 'phone') and prior.campaign = coalesce(enquiry -> 'campaign', '{}'::jsonb)
    then return 'duplicate'; end if;
    return 'conflict';
  end if;
  if (select count(*) from public.garageremade_consultations
      where rate_scope in (request_scope, previous_scope) and created_at > now() - interval '1 hour') >= 8 then
    return 'limited';
  end if;
  insert into public.garageremade_consultations (id, name, email, municipality, service, details, phone, campaign, rate_scope, notification_status, notification_next_attempt_at)
  values (enquiry_id, enquiry ->> 'name', enquiry_email, enquiry ->> 'municipality', enquiry ->> 'service',
    enquiry ->> 'details', enquiry ->> 'phone', coalesce(enquiry -> 'campaign', '{}'::jsonb), request_scope,
    case when enquiry -> 'notify_staff' = 'true'::jsonb then 'pending' else 'unconfigured' end,
    case when enquiry -> 'notify_staff' = 'true'::jsonb then now() end);
  return 'inserted';
end;
$$;

create function public.garageremade_claim_notification(claim_token uuid, request_id uuid default null)
returns table (id uuid, name text, email text, phone text, municipality text, service text, details text, attempts integer)
language sql set search_path = '' as $$
  with next_job as (
    select c.id from public.garageremade_consultations c
    where claim_token is not null and c.notification_status = 'pending'
      and c.notification_next_attempt_at <= now() and (request_id is null or request_id = c.id)
    order by c.notification_next_attempt_at, c.id
    limit 1 for update skip locked
  )
  update public.garageremade_consultations c
  set notification_claim_token = claim_token, notification_next_attempt_at = now() + interval '5 minutes',
      notification_attempts = c.notification_attempts + 1
  from next_job where c.id = next_job.id
  returning c.id, c.name, c.email, c.phone, c.municipality, c.service, c.details, c.notification_attempts;
$$;

create function public.garageremade_finish_notification(request_id uuid, claim_token uuid, message_id uuid, failure_code text)
returns boolean language sql set search_path = '' as $$
  with finished as (
    update public.garageremade_consultations c
    set notification_status = case when message_id is not null then 'sent'
          when failure_code = 'postmark_retries_exhausted' or c.notification_attempts >= 8 then 'failed' else 'pending' end,
        notification_claim_token = null,
        notification_message_id = message_id,
        notification_error = case when message_id is null then left(failure_code, 80) end,
        notification_next_attempt_at = now() + interval '10 minutes' * c.notification_attempts
    where c.id = request_id and c.notification_status = 'pending' and c.notification_claim_token = claim_token
    returning c.id
  ) select exists(select 1 from finished);
$$;

revoke all on function public.garageremade_claim_notification(uuid, uuid),
  public.garageremade_finish_notification(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.garageremade_claim_notification(uuid, uuid),
  public.garageremade_finish_notification(uuid, uuid, uuid, text) to service_role;

commit;
