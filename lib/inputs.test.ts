import { deepEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { consultationMaxBytes, validAppointment, validPin, validReviewPath, parseCampaign } from './inputs.ts';
import { publicOrigin, sameOrigin, smallBody } from './http.ts';

const id = 'ada152e6-efab-4a78-9e87-ec49f226587b';

test('accepts a consultation with a service URL and normalized reply details', () => {
  const body = new URLSearchParams({ id, name: ' Alex Smith ', email: ' Alex@example.com ', municipality: ' Vaughan ',
    service: 'garage-flooring', details: ' Make room to park. ', phone: '', website: '', utm_source: 'google' });
  const result = validAppointment(body);
  deepEqual(result, { id, name: 'Alex Smith', email: 'alex@example.com', municipality: 'Vaughan', service: 'garage-flooring',
    details: 'Make room to park.', phone: null, campaign: { utm_source: 'google' } });
  body.set('email', 'alex@');
  equal(validAppointment(body), null);
  body.set('email', 'alex@example.com');
  body.set('service', 'missing-service');
  equal(validAppointment(body), null);
});

test('only records the supported short campaign tags', () => {
  deepEqual(parseCampaign(new URLSearchParams({ utm_source: 'google', utm_campaign: 'x'.repeat(151), note: 'private' })), { utm_source: 'google' });
});

test('the encoded body limit covers a consultation with long Unicode fields', async () => {
  const fields = new URLSearchParams({ id, name: '李'.repeat(100), email: 'alex@example.com', municipality: '車'.repeat(100),
    service: 'not-sure', details: '車'.repeat(1500), utm_source: 'a'.repeat(150), utm_campaign: 'b'.repeat(150) });
  equal(Boolean(validAppointment(fields)), true);
  equal(await smallBody(new Request('https://example.com', { method: 'POST', body: fields }), consultationMaxBytes), fields.toString());
  equal(await smallBody(new Request('https://example.com', { method: 'POST', body: 'x'.repeat(consultationMaxBytes + 1) }), consultationMaxBytes), null);
});

test('loopback callbacks follow the browser hostname and reject cross-origin requests', () => {
  const request = (host: string, origin: string) => new Request('http://localhost:3137/test', { headers: { host, origin } });
  const local = request('127.0.0.1:3137', 'http://127.0.0.1:3137');
  equal(publicOrigin(local), 'http://127.0.0.1:3137');
  equal(sameOrigin(local), true);
  equal(sameOrigin(request('malicious.example', 'https://malicious.example')), false);
  equal(sameOrigin(request('127.0.0.1:8443', 'http://127.0.0.1:8443')), false);
  equal(sameOrigin(request('localhost:3137', 'https://malicious.example')), false);
});

test('allows only canonical public pages and known service routes for pins', () => {
  equal(validReviewPath('/'), true);
  equal(validReviewPath('/services/garage-flooring'), true);
  equal(validReviewPath('/design-review'), true);
  equal(validReviewPath('/design-review/foundations'), true);
  for (const path of ['/admin', '/api/review', '//outside.com', '/consultation?email=a@example.com', '/services/garage-flooring/', '/services/fake']) {
    equal(validReviewPath(path), false, path);
  }
});

test('accepts normalized anchors and rejects invalid coordinates and notes', () => {
  deepEqual(validPin({ path: '/services', anchor: 'service-cards', x: 0.2, y: 1, body: ' Revise the images ' }),
    { path: '/services', anchor: 'service-cards', x: 0.2, y: 1, body: 'Revise the images' });
  for (const invalid of [{ x: -1 }, { y: 1.01 }, { x: '0.2' }, { x: Number.NaN }, { body: ' ' },
    { anchor: '<img>' }, { path: '/admin' }, { body: 'x'.repeat(1601) }]) {
    equal(validPin({ path: '/', anchor: 'hero', x: 0, y: 1, body: 'Note', ...invalid }), null);
  }
});
