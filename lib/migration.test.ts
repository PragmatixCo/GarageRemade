import { after, before, test } from 'node:test';
import { equal, rejects } from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const reviewer = '728b9617-5011-4fc8-8ee8-cc697a00c346';
const outsider = '728b9617-5011-4fc8-8ee8-cc697a00c347';
const unverified = '728b9617-5011-4fc8-8ee8-cc697a00c348';

before(async () => {
  // Supabase supplies these roles, auth tables and the current JWT subject in a deployed project.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
    create table auth.identities (user_id uuid, provider text, identity_data jsonb);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(pg_catalog.current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
  `);
  const migrations = new URL('../supabase/migrations/', import.meta.url);
  for (const file of (await readdir(migrations)).filter((name) => name.endsWith('.sql')).sort()) {
    await db.exec(await readFile(new URL(file, migrations), 'utf8'));
  }
  for (const [id, email, verified] of [[reviewer, 'reviewer@example.com', true], [outsider, 'outsider@example.com', true], [unverified, 'unverified@example.com', false]] as const) {
    await db.query('insert into auth.users values ($1, $2, now())', [id, email]);
    await db.query("insert into auth.identities values ($1, 'google', $2::jsonb)", [id, JSON.stringify({ email, email_verified: verified })]);
  }
  await db.exec("insert into garageremade_private.review_admins values ('reviewer@example.com'), ('unverified@example.com')");
});

test('notification jobs are private, leased, scheduled for retry, and completed once', async () => {
  const lead = { id: '728b9617-5011-4fc8-8ee8-cc697a00c370', name: 'Alex', email: 'alex@example.com', municipality: 'Toronto', service: 'not-sure', details: 'Room for a car.', rate_scope: 'c'.repeat(64), notify_staff: true };
  const first = '728b9617-5011-4fc8-8ee8-cc697a00c371';
  const second = '728b9617-5011-4fc8-8ee8-cc697a00c372';
  const message = '728b9617-5011-4fc8-8ee8-cc697a00c373';
  const claim = (token: string) => db.query<{ id: string; attempts: number }>('select id, attempts from public.garageremade_claim_notification($1, $2)', [token, lead.id]);
  const finish = (token: string, messageId: string | null, failure: string | null) => db.query<{ completed: boolean }>('select public.garageremade_finish_notification($1, $2, $3, $4) as completed', [lead.id, token, messageId, failure]);
  await user(reviewer);
  await rejects(claim(first), /permission denied/i);
  await rejects(finish(first, message, null), /permission denied/i);
  await db.exec('set role service_role');
  // A pre-launch pending row has no queue timestamp and must never trigger a backfill.
  await db.query("insert into public.garageremade_consultations (id, name, email, municipality, service, details, notification_status) values ($1, 'Legacy', 'legacy@example.com', 'Toronto', 'not-sure', 'Old inquiry', 'pending')", ['728b9617-5011-4fc8-8ee8-cc697a00c369']);
  equal((await db.query('select id from public.garageremade_claim_notification($1)', [first])).rows.length, 0);
  const submit = () => db.query<{ result: string }>('select public.garageremade_submit_consultation($1::jsonb) as result', [JSON.stringify(lead)]);
  equal((await submit()).rows[0].result, 'inserted');
  equal((await submit()).rows[0].result, 'duplicate');
  equal((await claim(first)).rows[0].attempts, 1);
  equal((await claim(second)).rows.length, 0);
  equal((await finish(second, message, null)).rows[0].completed, false);
  equal((await finish(first, null, 'postmark_unavailable')).rows[0].completed, true);
  equal((await claim(second)).rows.length, 0);
  await db.query('update public.garageremade_consultations set notification_next_attempt_at = now() where id = $1', [lead.id]);
  equal((await claim(second)).rows[0].attempts, 2);
  equal((await finish(first, message, null)).rows[0].completed, false);
  equal((await finish(second, message, null)).rows[0].completed, true);
  equal((await claim(first)).rows.length, 0);
  const saved = await db.query<{ notification_status: string; notification_message_id: string }>('select notification_status, notification_message_id from public.garageremade_consultations where id = $1', [lead.id]);
  equal(saved.rows[0].notification_status, 'sent');
  equal(saved.rows[0].notification_message_id, message);
  await db.exec('reset role');
});
after(() => db.close());

async function user(id: string) {
  await db.exec('set role authenticated');
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
}

test('only the allowlisted, verified Google reviewer can create, read and resolve a pin', async () => {
  await user(reviewer);
  const column = await db.query<{ id: string }>("insert into public.garageremade_review_pins (path, anchor, x, y, body) values ('/', 'hero', .5, .25, 'Adjust the headline') returning id");
  const id = column.rows[0].id;
  equal((await db.query('select id, body from public.garageremade_review_pins')).rows.length, 1);
  equal((await db.query('update public.garageremade_review_pins set resolved_at = now() where id = $1 returning id', [id])).rows.length, 1);
  await rejects(db.query("update public.garageremade_review_pins set body = 'changed' where id = $1", [id]), /permission denied/i);
  await rejects(db.query('select author_id from public.garageremade_review_pins'), /permission denied/i);

  for (const id of [outsider, unverified]) {
    await user(id);
    equal((await db.query('select id, body from public.garageremade_review_pins')).rows.length, 0);
    await rejects(db.exec("insert into public.garageremade_review_pins (path, anchor, x, y, body) values ('/', 'hero', 0, 0, 'Not authorized')"), /row-level security/i);
  }

  await db.exec('set role anon');
  await rejects(db.query('select id from public.garageremade_review_pins'), /permission denied/i);
  await rejects(db.query('select public.garageremade_can_review()'), /permission denied/i);
  await db.exec('reset role');
});

test('consultations are server-only, idempotent and limited per request source', async () => {
  const lead = { id: '728b9617-5011-4fc8-8ee8-cc697a00c356', name: 'Alex', email: 'alex@example.com', municipality: 'Toronto', service: 'not-sure', details: 'Space to park.', rate_scope: 'a'.repeat(64) };
  const submit = (data: typeof lead & { previous_rate_scope?: string }) => db.query<{ result: string }>('select public.garageremade_submit_consultation($1::jsonb) as result', [JSON.stringify(data)]);
  await db.exec('set role anon');
  await rejects(submit(lead), /permission denied/i);
  await user(reviewer);
  await rejects(db.query('select id from public.garageremade_consultations'), /permission denied/i);
  await rejects(submit(lead), /permission denied/i);
  await db.exec('set role service_role');
  equal((await submit(lead)).rows[0].result, 'inserted');
  equal((await submit(lead)).rows[0].result, 'duplicate');
  equal((await submit({ ...lead, details: 'Updated scope.' })).rows[0].result, 'conflict');
  for (const suffix of ['357', '358', '359', '360', '361', '362', '363', '364']) {
    const result = await submit({ ...lead, id: `728b9617-5011-4fc8-8ee8-cc697a00c${suffix}` });
    equal(result.rows[0].result, suffix === '364' ? 'limited' : 'inserted');
  }
  const nextDay = { ...lead, id: '728b9617-5011-4fc8-8ee8-cc697a00c364', rate_scope: 'b'.repeat(64) };
  equal((await submit({ ...nextDay, previous_rate_scope: lead.rate_scope })).rows[0].result, 'limited');
  await db.exec('reset role');
  await db.exec("update public.garageremade_consultations set created_at = now() - interval '61 minutes'");
  await db.exec('set role service_role');
  equal((await submit({ ...nextDay, previous_rate_scope: lead.rate_scope })).rows[0].result, 'inserted');
  equal((await db.query<{ notification_status: string }>('select notification_status from public.garageremade_consultations where id = $1', [nextDay.id])).rows[0].notification_status, 'unconfigured');
  equal((await db.query('select id from public.garageremade_consultations where rate_scope in ($1, $2)', [lead.rate_scope, nextDay.rate_scope])).rows.length, 9);
  await db.exec('reset role');
});
