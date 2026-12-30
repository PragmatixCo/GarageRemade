begin;

create schema if not exists garageremade_private;
revoke all on schema garageremade_private from public, anon, authenticated;

create table garageremade_private.review_admins (
  email text primary key check (email = lower(btrim(email)) and char_length(email) between 3 and 254)
);

create function public.garageremade_can_review()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join garageremade_private.review_admins a on a.email = lower(u.email)
    join auth.identities i on i.user_id = u.id and i.provider = 'google'
    where u.id = (select auth.uid())
      and u.email_confirmed_at is not null
      and lower(i.identity_data ->> 'email') = a.email
      and i.identity_data ->> 'email_verified' = 'true'
  );
$$;
revoke all on function public.garageremade_can_review() from public, anon, authenticated;
grant execute on function public.garageremade_can_review() to authenticated;

create table public.garageremade_review_pins (
  id uuid primary key default gen_random_uuid(),
  path text not null check (path = '/' or path ~ '^/[a-z0-9-]+(/[a-z0-9-]+)?$'),
  anchor text not null check (anchor ~ '^[a-z0-9-]{1,80}$'),
  x double precision not null check (x between 0 and 1),
  y double precision not null check (y between 0 and 1),
  body text not null check (char_length(btrim(body)) between 1 and 1600 and char_length(body) <= 1600),
  author_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index garageremade_review_path_idx on public.garageremade_review_pins (path, created_at);
alter table public.garageremade_review_pins enable row level security;
revoke all on public.garageremade_review_pins from public, anon, authenticated;
grant select (id, path, anchor, x, y, body, created_at, resolved_at) on public.garageremade_review_pins to authenticated;
grant insert (path, anchor, x, y, body) on public.garageremade_review_pins to authenticated;
grant update (resolved_at) on public.garageremade_review_pins to authenticated;

create policy "Reviewers may read pins" on public.garageremade_review_pins for select to authenticated
  using ((select public.garageremade_can_review()));
create policy "Reviewers may create pins" on public.garageremade_review_pins for insert to authenticated
  with check ((select public.garageremade_can_review()) and author_id = (select auth.uid()));
create policy "Reviewers may resolve and reopen pins" on public.garageremade_review_pins for update to authenticated
  using ((select public.garageremade_can_review())) with check ((select public.garageremade_can_review()));

create table public.garageremade_consultations (
  id uuid primary key,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  municipality text not null check (char_length(btrim(municipality)) between 1 and 100),
  service text not null check (service in ('not-sure', 'garage-flooring', 'garage-cabinetry', 'garage-storage', 'lighting-and-finishes', 'garage-makeovers')),
  details text not null check (char_length(btrim(details)) between 1 and 1500),
  phone text check (phone is null or char_length(phone) <= 30),
  campaign jsonb not null default '{}'::jsonb check (jsonb_typeof(campaign) = 'object'),
  created_at timestamptz not null default now(),
  notification_status text not null default 'pending' check (notification_status in ('pending', 'sent', 'failed', 'unconfigured'))
);

create index garageremade_consultation_rate_idx on public.garageremade_consultations (email, created_at);
alter table public.garageremade_consultations enable row level security;
revoke all on public.garageremade_consultations from public, anon, authenticated;
grant select, insert, update (notification_status) on public.garageremade_consultations to service_role;

create function public.garageremade_submit_consultation(enquiry jsonb)
returns text
language plpgsql
set search_path = ''
as $$
declare
  enquiry_id uuid := (enquiry ->> 'id')::uuid;
  enquiry_email text := lower(enquiry ->> 'email');
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(enquiry_email, 731));
  if exists (select 1 from public.garageremade_consultations where id = enquiry_id) then
    return 'duplicate';
  end if;
  if (select count(*) from public.garageremade_consultations where email = enquiry_email and created_at > now() - interval '1 hour') >= 4 then
    return 'limited';
  end if;
  insert into public.garageremade_consultations (id, name, email, municipality, service, details, phone, campaign)
  values (enquiry_id, enquiry ->> 'name', enquiry_email, enquiry ->> 'municipality', enquiry ->> 'service',
    enquiry ->> 'details', enquiry ->> 'phone', coalesce(enquiry -> 'campaign', '{}'::jsonb))
  on conflict (id) do nothing;
  if found then return 'inserted'; end if;
  return 'duplicate';
end;
$$;
revoke all on function public.garageremade_submit_consultation(jsonb) from public, anon, authenticated;
grant execute on function public.garageremade_submit_consultation(jsonb) to service_role;

commit;
