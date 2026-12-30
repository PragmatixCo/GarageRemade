import { deepEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { deliverNotification } from './postmark.ts';

const job = { id: '728b9617-5011-4fc8-8ee8-cc697a00c370', name: 'Alex', email: 'alex@example.com', phone: null, municipality: 'Toronto', service: 'not-sure', details: 'Garage storage', attempts: 1 };
const config = { token: 'test-token', from: 'info@example.com', to: 'staff@example.com' };
const messageId = '728b9617-5011-4fc8-8ee8-cc697a00c373';

test('Postmark sends a staff notification tied to the saved request', async () => {
  const result = await deliverNotification(job, config, async (url, options) => {
    equal(url, 'https://api.postmarkapp.com/email');
    equal(options?.method, 'POST');
    const body = JSON.parse(String(options?.body));
    equal(body.To, config.to);
    equal(body.ReplyTo, job.email);
    equal(body.Metadata.consultation_id, job.id);
    return Response.json({ ErrorCode: 0, MessageID: messageId });
  });
  deepEqual(result, { messageId, error: null });
});

test('a retry reconciles the original Postmark message before sending again', async () => {
  const result = await deliverNotification({ ...job, attempts: 2 }, config, async (url, options) => {
    equal(options?.method, undefined);
    equal(new URL(String(url)).searchParams.get('metadata_consultation_id'), job.id);
    return Response.json({ Messages: [{ MessageID: messageId }] });
  });
  deepEqual(result, { messageId, error: null });
});

test('a failed Postmark lookup defers retry and a rejected send records a safe failure', async () => {
  const reject = async () => new Response(null, { status: 503 });
  deepEqual(await deliverNotification({ ...job, attempts: 2 }, config, reject), { messageId: null, error: 'postmark_lookup_503' });
  deepEqual(await deliverNotification(job, config, reject), { messageId: null, error: 'postmark_send_503' });
});

test('after five send attempts a final search can confirm delivery without another send', async () => {
  const exhausted = { ...job, attempts: 6 };
  deepEqual(await deliverNotification(exhausted, config, async () => Response.json({ Messages: [{ MessageID: messageId }] })), { messageId, error: null });
  deepEqual(await deliverNotification(exhausted, config, async (url, options) => {
    equal(options?.method, undefined);
    return Response.json({ Messages: [] });
  }), { messageId: null, error: 'postmark_retries_exhausted' });
});
