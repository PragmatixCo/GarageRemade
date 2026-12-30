import type { Metadata } from 'next';
import { ConsultationBand, PageIntro } from '@/components/marketing';
import { assets, projectConcepts } from '@/lib/content';

export const metadata: Metadata = { title: 'Garage project ideas', alternates: { canonical: '/projects' } };

export default function ProjectsPage() {
  return (
    <>
      <PageIntro title="Garage project ideas" summary="Explore a few ways to get more use from the garage, from clearing a parking bay to creating a dedicated place to work." />
      <section className="gr-section" aria-labelledby="concept-heading" data-review-anchor="concepts" data-review-label="Concept gallery">
        <div className="gr-wrap">
          <div className="section-intro gr-stack"><h2 id="concept-heading">Garage concepts</h2><p>These illustrative images show possible layouts and finishes.</p></div>
          <div className="gr-grid concept-grid">
            {projectConcepts.map(({ title, image, alt, body }, index) => (
              <figure className="concept-card" data-review-anchor={`concept-${index + 1}`} data-review-label={title} key={title}>
                <img src={`${assets}/${image}`} alt={alt} width="960" height="640" loading="lazy" />
                <figcaption className="gr-stack"><h3>{title}</h3><p>{body}</p></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
      <ConsultationBand />
    </>
  );
}
