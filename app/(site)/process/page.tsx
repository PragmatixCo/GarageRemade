import type { Metadata } from 'next';
import { ConsultationBand, PageIntro, ProcessSteps } from '@/components/marketing';

export const metadata: Metadata = { title: 'Our garage renovation process', alternates: { canonical: '/process' } };

export default function ProcessPage() {
  return (
    <>
      <PageIntro title="From walkthrough to handover" summary="One team coordinates the agreed work. You know what’s included, who to contact and what happens next." />
      <section className="gr-section" aria-labelledby="process-steps" data-review-anchor="process" data-review-label="Renovation steps">
        <div className="gr-wrap"><div className="section-intro"><h2 id="process-steps">How the work comes together</h2></div><ProcessSteps /></div>
      </section>
      <section className="gr-section gr-section--muted" data-review-anchor="questions" data-review-label="Common consultation questions">
        <div className="gr-wrap detail-grid">
          <h2>Before we meet</h2>
          <div className="gr-stack question-list">
            <details><summary>Can I start with one upgrade?</summary><p>Yes. Tell us which part of the garage you want to improve and how you use the rest of the space.</p></details>
            <details><summary>What should I prepare for a consultation?</summary><p>Think about what you need to park, store or do in the garage. Mention any concrete damage, access issues or equipment you need to keep.</p></details>
            <details><summary>When will I know the scope and timing?</summary><p>We review the proposed scope, finish choices and installation window after we’ve talked through the garage and checked what the work requires.</p></details>
          </div>
        </div>
      </section>
      <ConsultationBand />
    </>
  );
}
