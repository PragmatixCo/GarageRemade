import type { Metadata } from 'next';
import { PageIntro } from '@/components/marketing';
import { business } from '@/lib/content';

export const metadata: Metadata = { title: 'Privacy', alternates: { canonical: '/privacy' } };

export default function PrivacyPage() {
  return (
    <>
      <PageIntro title="Privacy" summary="How GarageRemade uses the information you share when you contact us." />
      <section className="gr-section" data-review-anchor="notice" data-review-label="Privacy notice">
        <div className="gr-wrap gr-stack"><div className="gr-stack gr-measure">
          <h2>Consultation requests</h2>
          <p>We use your contact details, municipality and project information to respond to your request and discuss the proposed work. Where a link includes advertising campaign tags, we record those tags with the enquiry so we can understand where it came from.</p>
          <h2>Storage and contact</h2>
          <p>We use service providers to host the website, store enquiries and deliver notifications. We keep enquiry information for follow-up, project administration and applicable recordkeeping. Please share only what we need to understand your request.</p>
          <h2>Privacy questions</h2>
          <p>To ask about the information you shared or request a correction, email <a href={`mailto:${business.email}`}>{business.email}</a> or call <a href={`tel:${business.tel}`}>{business.phone}</a>.</p>
        </div></div>
      </section>
    </>
  );
}
