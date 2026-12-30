import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ConsultationBand } from '@/components/marketing';
import { assets, services } from '@/lib/content';

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return services.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = services.find((item) => item.slug === slug);
  if (!service) return {};
  return { title: service.title, description: service.intro, alternates: { canonical: `/services/${slug}` } };
}

export default async function ServicePage({ params }: PageProps) {
  const { slug } = await params;
  const service = services.find((item) => item.slug === slug);
  if (!service) notFound();
  return (
    <>
      <section className="gr-inverse split-intro" data-review-anchor="intro" data-review-label="Service introduction">
        <div className="gr-wrap split-grid">
          <div className="gr-stack split-copy">
            <a className="gr-meta" href="/services">← All services</a><h1>{service.title}</h1><p>{service.intro}</p>
            <div><a className="gr-button" href={`/consultation?service=${slug}`}>Request a consultation</a></div>
          </div>
          <figure><img src={`${assets}/${service.image}`} alt={service.alt} width="960" height="640" fetchPriority="high" /><figcaption className="gr-meta">Illustrative garage concept</figcaption></figure>
        </div>
      </section>
      <section className="gr-section" data-review-anchor="scope" data-review-label="Service scope" aria-labelledby="scope-title">
        <div className="gr-wrap detail-grid">
          <div className="gr-stack"><h2 id="scope-title">Plan around your garage</h2><p className="gr-measure">{service.detail}</p></div>
          <ul className="detail-list">{service.points.map((point) => <li key={point}>{point}</li>)}</ul>
        </div>
      </section>
      <ConsultationBand service={slug} />
    </>
  );
}
