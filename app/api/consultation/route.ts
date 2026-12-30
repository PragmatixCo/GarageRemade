import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { after } from 'next/server';
import { business } from '@/lib/content';
import { processNotification } from '@/lib/consultation-notifications';
import { privateJson, publicOrigin, sameOrigin, smallBody } from '@/lib/http';
import { campaignKeys, consultationMaxBytes, validAppointment } from '@/lib/inputs';
import { postmarkConfig } from '@/lib/postmark';
import { consultationStore } from '@/lib/supabase-server';

export const maxDuration = 30;

function requestScopes(request: Request, key: string, email: string) {
  const forwarded = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim() : null;
  const source = forwarded && isIP(forwarded) ? `address:${forwarded}` : `email:${email}`;
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0, 10);
  const hourAgo = new Date(now - 3_600_000).toISOString().slice(0, 10);
  const scopeFor = (date: string) => createHmac('sha256', key).update(`garageremade:consultation:v1:${date}:${source}`).digest('hex');
  return { rate_scope: scopeFor(day), previous_rate_scope: hourAgo === day ? null : scopeFor(hourAgo) };
}

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function nativeError(message: string, status: number, retry?: URLSearchParams) {
  const retryForm = retry ? `<form action="/api/consultation" method="post">
    ${['id', 'name', 'email', 'phone', 'municipality', 'service', 'details', ...campaignKeys].map((name) => {
      const value = retry.get(name);
      return value === null ? '' : `<input type="hidden" name="${name}" value="${escapeHtml(value)}">`;
    }).join('')}
    <button class="gr-button" type="submit">Retry the same request</button>
  </form>` : '';
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>GarageRemade consultation</title><link rel="stylesheet" href="/design-system/components.css"></head>
  <body><main class="gr-section"><div class="gr-wrap gr-stack"><h1>Garage consultation</h1><p>${escapeHtml(message)}</p>${retryForm}
  <p>Use your browser’s Back button to edit your details, or <a href="/consultation">open a new consultation form</a>.</p>
  <p><a href="tel:${business.tel}">${business.phone}</a> · <a href="mailto:${business.email}">${business.email}</a></p></div></main></body></html>`, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'self'; font-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}

export async function POST(request: Request) {
  const reply = (message: string, status: number, retry?: URLSearchParams) => {
    if (request.headers.get('accept')?.includes('application/json')) return privateJson({ message }, status);
    if (status >= 400) return nativeError(message, status, retry);
    const page = new URL('/consultation', publicOrigin(request));
    page.searchParams.set('notice', 'received');
    return Response.redirect(page, 303);
  };
  if (!sameOrigin(request)) return reply('Invalid request origin.', 403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return reply('Unsupported request format.', 415);
  const body = await smallBody(request, consultationMaxBytes);
  if (body === null) return reply('The request was too long.', 413);
  const fields = new URLSearchParams(body);
  if (fields.get('website')) return reply('Request received.', 201);
  const lead = validAppointment(fields);
  if (!lead) return reply('Check your name, email, municipality and project details.', 400);

  const store = consultationStore();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!store || !key) return reply('Online submission is unavailable. Please email or call us.', 503, fields);
  const notifications = postmarkConfig();
  const { data, error } = await store.rpc('garageremade_submit_consultation', {
    enquiry: { ...lead, ...requestScopes(request, key, lead.email), notify_staff: process.env.POSTMARK_NOTIFICATIONS_ENABLED === 'true' },
  });
  if (error || !['inserted', 'duplicate', 'limited', 'conflict'].includes(data)) return reply('We couldn’t confirm receipt. Please try again or contact us directly.', 503, fields);
  if (data === 'conflict') return reply('Another request already used this reference. Please submit your updated details again.', 409);
  if (data === 'limited') return reply('Too many requests from this connection. Wait before trying again, or call or email us if you need help.', 429, fields);
  if (notifications) after(async () => {
    try { await processNotification(store, notifications, lead.id); }
    catch { console.error('Could not process a queued consultation notification'); }
  });
  return reply('Request received.', data === 'inserted' ? 201 : 200);
}
