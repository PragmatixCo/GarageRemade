import { isUuid } from './inputs.ts';

export type NotificationJob = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  municipality: string;
  service: string;
  details: string;
  attempts: number;
};

export function postmarkConfig() {
  const token = process.env.POSTMARK_SERVER_TOKEN;
  const from = process.env.CONSULTATION_FROM_EMAIL;
  const to = process.env.CONSULTATION_TO_EMAIL;
  if (process.env.POSTMARK_NOTIFICATIONS_ENABLED !== 'true' || !token || !from || !to) return null;
  return { token, from, to };
}

export async function deliverNotification(job: NotificationJob, config: NonNullable<ReturnType<typeof postmarkConfig>>, transport = fetch) {
  const headers = { Accept: 'application/json', 'X-Postmark-Server-Token': config.token };
  try {
    // Reconcile an earlier ambiguous send before submitting the same notification again.
    if (job.attempts > 1) {
      const search = new URLSearchParams({ count: '1', offset: '0', metadata_consultation_id: job.id });
      const found = await transport(`https://api.postmarkapp.com/messages/outbound?${search}`, { headers, signal: AbortSignal.timeout(6000) });
      if (!found.ok) return { messageId: null, error: `postmark_lookup_${found.status}` };
      const { Messages } = await found.json();
      if (!Array.isArray(Messages)) return { messageId: null, error: 'postmark_lookup_response' };
      if (Messages.length) {
        const messageId = Messages[0]?.MessageID;
        return isUuid(messageId) ? { messageId, error: null } : { messageId: null, error: 'postmark_lookup_message' };
      }
      if (job.attempts > 5) return { messageId: null, error: 'postmark_retries_exhausted' };
    }

    const response = await transport('https://api.postmarkapp.com/email', {
      method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        From: config.from, To: config.to, ReplyTo: job.email, MessageStream: 'outbound',
        Subject: 'New GarageRemade consultation request',
        TextBody: `Name: ${job.name}\nEmail: ${job.email}\nPhone: ${job.phone ?? 'Not supplied'}\nMunicipality: ${job.municipality}\nService: ${job.service}\n\n${job.details}\n\nRequest reference: ${job.id}`,
        Tag: 'garage-consultation', Metadata: { consultation_id: job.id }, TrackOpens: false, TrackLinks: 'None',
      }),
    });
    if (!response.ok) return { messageId: null, error: `postmark_send_${response.status}` };
    const { ErrorCode, MessageID } = await response.json();
    if (ErrorCode !== 0 || !isUuid(MessageID)) return { messageId: null, error: 'postmark_send_response' };
    return { messageId: MessageID, error: null };
  } catch {
    return { messageId: null, error: 'postmark_unavailable' };
  }
}
