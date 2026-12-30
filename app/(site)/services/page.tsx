import type { Metadata } from 'next';
import { ConsultationBand, PageIntro, ServiceTiles } from '@/components/marketing';

export const metadata: Metadata = { title: 'Garage renovation services', alternates: { canonical: '/services' } };

export default function ServicesPage() {
  return (
    <>
      <PageIntro title="Garage renovation services" summary="Start with a floor, better storage or a brighter work area. We can also plan and coordinate the whole garage." />
      <section className="gr-section" aria-labelledby="services-heading" data-review-anchor="services" data-review-label="Service choices">
        <div className="gr-wrap">
          <div className="section-intro gr-stack"><h2 id="services-heading">Choose what to improve</h2><p>See what each service can change and what we check at the walkthrough.</p></div>
          <ServiceTiles />
        </div>
      </section>
      <ConsultationBand />
    </>
  );
}
