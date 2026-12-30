import { business } from '@/lib/content';
import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { privateJson, publicOrigin, sameOrigin, smallBody } from '@/lib/http';
import { consultationMaxBytes, validAppointment } from '@/lib/inputs';
import { consultationStore } from '@/lib/supabase-server';

type Lead = NonNullable<ReturnType<typeof validAppointment>>;

function requestScope(request: Request, key: string, email: string) {
  const forwarded = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.split(',')[0].trim() : null;
  const source = forwarded && isIP(forwarded) ? `address:${forwarded}` : `email:${email}`;
  const day = new Date().toISOString().slice(0, 10);
  return createHmac('sha256', key).update(`garageremade:consultation:v1:${day}:${source}`).digest('hex');
}

async function notify(lead: Lead): Promise<'sent' | 'failed' | 'unconfigured'> {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  const from = process.env.CONSULTATION_FROM_EMAIL;
  if (!token || !from) return 'unconfigured';
  try {
    const response = await fetch('https://api.postmarkapp.com/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-Postmark-Server-Token': token },
      signal: AbortSignal.timeout(4500),
      body: JSON.stringify({
        From: from, To: process.env.CONSULTATION_TO_EMAIL || business.email, ReplyTo: lead.email,
        Subject: 'New GarageRemade consultation request', MessageStream: 'outbound',
        TextBody: `Name: ${lead.name}\nEmail: ${lead.email}\nPhone: ${lead.phone || 'Not supplied'}\nMunicipality: ${lead.municipality}\nService: ${lead.service}\n\n${lead.details}\n\nReference: ${lead.id}`,
      }),
    });
    return response.ok ? 'sent' : 'failed';
  } catch { return 'failed'; }
}

export async function POST(request: Request) {
  const reply = (message: string, status: number) => {
    if (request.headers.get('accept')?.includes('application/json')) return privateJson({ message }, status);
    const page = new URL('/consultation', publicOrigin(request));
    page.searchParams.set('notice', status < 300 ? 'received' : status < 500 ? 'invalid' : 'unavailable');
    return Response.redirect(page, 303);
  };
  if (!sameOrigin(request)) return reply('Invalid request origin.', 403);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/x-www-form-urlencoded') return reply('Unsupported request format.', 415);
  const body = await smallBody(request, consultationMaxBytes);
  if (body === null) return reply('The request was too long.', 413);
  const fields = new URLSearchParams(body);
  if (fields.get('website')) return reply('Request received.', 201);
  if (!fields.has('id')) fields.set('id', crypto.randomUUID());
  const lead = validAppointment(fields);
  if (!lead) return reply('Check your name, email, municipality and project details.', 400);

  const store = consultationStore();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!store || !key) return reply('Online submission is unavailable. Please email or call us.', 503);
  const { data, error } = await store.rpc('garageremade_submit_consultation', { enquiry: { ...lead, rate_scope: requestScope(request, key, lead.email) } });
  if (error || !['inserted', 'duplicate', 'limited', 'conflict'].includes(data)) return reply('We couldn’t confirm receipt. Please try again or contact us directly.', 503);
  if (data === 'conflict') return reply('Another request already used this reference. Please submit your updated details again.', 409);
  if (data === 'limited') return reply('Too many requests from this connection. Please call or email us if you need help.', 429);
  if (data === 'inserted') {
    const notification_status = await notify(lead);
    await store.from('garageremade_consultations').update({ notification_status }).eq('id', lead.id);
  }
  return reply('Request received.', data === 'inserted' ? 201 : 200);
}
