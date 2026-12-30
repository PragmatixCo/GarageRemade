import { deepEqual, equal } from 'node:assert/strict';
import { test } from 'node:test';
import { validAppointment, validPin, validReviewPath, parseCampaign } from './inputs.ts';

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
