import { publicPages, services } from './content.ts';

export const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
// Form encoding can expand a three-byte Unicode character to nine bytes.
export const consultationMaxBytes = 24_000;
export const reviewPaths = [...publicPages, ...services.map(({ slug }) => `/services/${slug}`), '/design-review', '/design-review/foundations'];

export function validReviewPath(path: unknown): path is string {
  return typeof path === 'string' && reviewPaths.includes(path);
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function parseCampaign(fields: URLSearchParams) {
  const campaign: Record<string, string> = {};
  for (const key of campaignKeys) {
    const value = fields.get(key)?.trim();
    if (value && /^[a-z0-9 ._+~()/-]{1,150}$/i.test(value)) campaign[key] = value;
  }
  return campaign;
}

export function validAppointment(fields: URLSearchParams) {
  const id = fields.get('id');
  const name = fields.get('name')?.trim() ?? '';
  const email = fields.get('email')?.trim().toLowerCase() ?? '';
  const municipality = fields.get('municipality')?.trim() ?? '';
  const service = fields.get('service')?.trim() ?? '';
  const details = fields.get('details')?.trim() ?? '';
  const phone = fields.get('phone')?.trim() ?? '';
  const phoneDigits = phone.replace(/[^0-9]/g, '');
  if (!isUuid(id) || !name || name.length > 100 || !municipality || municipality.length > 100 ||
      email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9-]+\.)+[a-z]{2,63}$/i.test(email) ||
      !details || details.length > 1500 ||
      (phone && (!/^[0-9+(). -]{7,30}$/.test(phone) || phoneDigits.length < 7 || phoneDigits.length > 16)) ||
      (service !== 'not-sure' && !services.some(({ slug }) => slug === service))) return null;
  return { id, name, email, municipality, service, details, phone: phone || null, campaign: parseCampaign(fields) };
}

export function validPin(value: unknown) {
  if (!value || typeof value !== 'object') return null;
  const { path, anchor, x, y, body } = value as Record<string, unknown>;
  if (!validReviewPath(path) || typeof anchor !== 'string' || !/^[a-z0-9-]{1,80}$/.test(anchor) ||
      typeof x !== 'number' || !Number.isFinite(x) || x < 0 || x > 1 ||
      typeof y !== 'number' || !Number.isFinite(y) || y < 0 || y > 1 || typeof body !== 'string') return null;
  const note = body.trim();
  if (!note || note.length > 1600) return null;
  return { path, anchor, x, y, body: note };
}
