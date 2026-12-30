import { privateJson, sameOrigin, smallBody } from '@/lib/http';
import { isUuid, validPin, validReviewPath } from '@/lib/inputs';
import { pinFields, reviewOffset, reviewPageSize } from '@/lib/review-types';
import { reviewAccess } from '@/lib/supabase-server';

type DeniedAccess = Exclude<Awaited<ReturnType<typeof reviewAccess>>['level'], 'reviewer'>;

function refuse(level: DeniedAccess) {
  if (level === 'anonymous') return privateJson({ message: 'Sign in to use the private review tools.' }, 401);
  if (level === 'denied') return privateJson({ message: 'This account isn’t on the review list.' }, 403);
  return privateJson({ message: 'The review service is unavailable.' }, 503);
}

async function readJson(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return null;
  try {
    const body = await smallBody(request, 10_000);
    return body ? JSON.parse(body) : null;
  } catch { return null; }
}

export async function GET(request: Request) {
  const access = await reviewAccess(true);
  if (access.level !== 'reviewer') return refuse(access.level);
  const parameters = new URL(request.url).searchParams;
  if (parameters.get('access') === '1') return privateJson({ allowed: true });
  const path = parameters.get('path');
  if (!validReviewPath(path)) return privateJson({ message: 'Choose a public page to review.' }, 400);
  const offset = reviewOffset(parameters.get('offset'));
  const selected = parameters.get('pin');
  const { data, error } = await access.client.from('garageremade_review_pins').select(pinFields).eq('path', path)
    .order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + reviewPageSize);
  if (error || !data) return privateJson({ message: 'Could not load comments.' }, 503);
  const pins = data.slice(0, reviewPageSize);
  if (isUuid(selected) && !pins.some(({ id }) => id === selected)) {
    const linked = await access.client.from('garageremade_review_pins').select(pinFields).eq('path', path).eq('id', selected).maybeSingle();
    if (linked.error) return privateJson({ message: 'Could not load the linked comment.' }, 503);
    if (linked.data) pins.push(linked.data);
  }
  return privateJson({ pins, nextOffset: data.length > reviewPageSize ? offset + reviewPageSize : null });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return privateJson({ message: 'Invalid request origin.' }, 403);
  const access = await reviewAccess(true);
  if (access.level !== 'reviewer') return refuse(access.level);
  const note = validPin(await readJson(request));
  if (!note) return privateJson({ message: 'Choose a location and enter a comment of up to 1,600 characters.' }, 400);
  const { data, error } = await access.client.from('garageremade_review_pins').insert(note).select(pinFields).single();
  return error ? privateJson({ message: 'Could not save the comment.' }, 503) : privateJson({ pin: data }, 201);
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return privateJson({ message: 'Invalid request origin.' }, 403);
  const access = await reviewAccess(true);
  if (access.level !== 'reviewer') return refuse(access.level);
  const item = await readJson(request);
  if (!item || !isUuid(item.id) || typeof item.resolved !== 'boolean') return privateJson({ message: 'Choose a comment and status.' }, 400);
  const { data, error } = await access.client.from('garageremade_review_pins')
    .update({ resolved_at: item.resolved ? new Date().toISOString() : null }).eq('id', item.id).select(pinFields).maybeSingle();
  if (error) return privateJson({ message: 'Could not update this comment.' }, 503);
  if (!data) return privateJson({ message: 'That comment was not found.' }, 404);
  return privateJson({ pin: data });
}
