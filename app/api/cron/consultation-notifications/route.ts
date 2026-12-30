import { timingSafeEqual } from 'node:crypto';
import { processNotification } from '@/lib/consultation-notifications';
import { privateJson } from '@/lib/http';
import { postmarkConfig } from '@/lib/postmark';
import { consultationStore } from '@/lib/supabase-server';

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const received = Buffer.from(request.headers.get('authorization') ?? '');
  const expected = Buffer.from(`Bearer ${secret ?? ''}`);
  if (!secret || received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return privateJson({ message: 'Unauthorized.' }, 401);
  }
  const config = postmarkConfig();
  const store = consultationStore();
  if (!config || !store) return privateJson({ message: 'Consultation notifications are unavailable.' }, 503);
  try {
    let processed = 0;
    const deadline = Date.now() + 40_000;
    while (processed < 20 && Date.now() < deadline && await processNotification(store, config)) processed++;
    return privateJson({ processed }, 200);
  } catch {
    return privateJson({ message: 'Could not process consultation notifications.' }, 503);
  }
}
