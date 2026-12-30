import type { Metadata } from 'next';
import { ConsultationBand, PageIntro } from '@/components/marketing';
import { assets } from '@/lib/content';

export const metadata: Metadata = { title: 'About GarageRemade', alternates: { canonical: '/about' } };

export default function AboutPage() {
  return (
    <>
      <PageIntro title="About GarageRemade" summary="We renovate garages across the Greater Toronto Area so they’re easier to park in, organise and use." />
      <section className="gr-section" data-review-anchor="approach" data-review-label="About the team" aria-labelledby="approach-title">
        <div className="gr-wrap detail-grid">
          <div className="gr-stack">
            <h2 id="approach-title">A clear plan for the way you use the garage</h2>
            <p>GarageRemade is founder-led, with more than 25 years of construction experience behind the business. We plan around how you want to use your garage and coordinate the flooring, storage, lighting and finishes you agree to.</p>
            <p>Some garages need room for a car and gear. Others need a better work area or a complete finish. We start with your priorities, walk through the scope and keep one point of contact through handover.</p>
          </div>
          <figure className="concept-card"><img src={`${assets}/garage-concept.jpg`} alt="Illustrative garage with clear parking space and fitted storage" width="1536" height="1024" /><figcaption className="gr-meta">Illustrative garage concept</figcaption></figure>
        </div>
      </section>
      <ConsultationBand />
    </>
  );
}
