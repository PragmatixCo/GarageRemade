import type { Metadata } from 'next';
import { randomUUID } from 'node:crypto';
import { ConsultationForm } from '@/components/consultation-form';
import { PageIntro } from '@/components/marketing';
import { business, services } from '@/lib/content';

export const metadata: Metadata = { title: 'Request a garage consultation', alternates: { canonical: '/consultation' } };

const notices: Record<string, string> = {
  received: 'Your request was received. We’ll use your contact details to follow up.',
  invalid: 'Please check your details and try again.',
  unavailable: 'Online submission is unavailable. Please email or call us.',
};

export default async function ConsultationPage({ searchParams }: { searchParams: Promise<{ service?: string; notice?: string }> }) {
  const { service, notice } = await searchParams;
  const selected = services.some(({ slug }) => slug === service) ? service! : 'not-sure';
  const canSubmit = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY);
  return (
    <>
      <PageIntro title="Tell us about your garage" summary="Share where the garage is and what you’d like to change. We’ll discuss what fits your space and the next step." />
      <section className="gr-section" data-review-anchor="contact" data-review-label="Contact and consultation form">
        <div className="gr-wrap consultation-grid">
          <div className="gr-stack contact-options" data-review-anchor="contact-details" data-review-label="Contact details">
            <h2>Contact GarageRemade</h2>
            <a href={`tel:${business.tel}`}>{business.phone}</a><a href={`mailto:${business.email}`}>{business.email}</a>
            <address>{business.street}<br />{business.city}</address>
            <p>We work across the GTA and confirm availability for your municipality when we follow up.</p>
            {!canSubmit && <p className="gr-meta">Use the form to prepare an email, or contact us directly.</p>}
          </div>
          <div data-review-anchor="consultation-form" data-review-label="Consultation form">
            <ConsultationForm requestId={randomUUID()} selected={selected} canSubmit={canSubmit} initialNotice={notice && Object.hasOwn(notices, notice) ? notices[notice] : ''} />
          </div>
        </div>
      </section>
    </>
  );
}
