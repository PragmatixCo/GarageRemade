import { randomUUID } from 'node:crypto';
import { deliverNotification, postmarkConfig, type NotificationJob } from '@/lib/postmark';
import { consultationStore } from '@/lib/supabase-server';

export async function processNotification(store: NonNullable<ReturnType<typeof consultationStore>>, config: NonNullable<ReturnType<typeof postmarkConfig>>, requestId?: string) {
  const token = randomUUID();
  const { data, error } = await store.rpc('garageremade_claim_notification', { claim_token: token, request_id: requestId ?? null }).maybeSingle();
  if (error) throw new Error('Could not claim consultation notification');
  if (!data) return false;
  const job = data as NotificationJob;
  const delivery = await deliverNotification(job, config);
  const completed = await store.rpc('garageremade_finish_notification', {
    request_id: job.id, claim_token: token, message_id: delivery.messageId, failure_code: delivery.error,
  });
  if (completed.error || completed.data !== true) throw new Error('Could not save consultation notification outcome');
  return true;
}
