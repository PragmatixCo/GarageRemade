import type { ReactNode } from 'react';
import { assets, business, processSteps, services } from '@/lib/content';

const navigation = [
  ['/services', 'Services'], ['/projects', 'Projects'], ['/process', 'Our process'], ['/about', 'About'],
] as const;

const navLinks = navigation.map(([path, label]) => <a key={path} href={path}>{label}</a>);

export function SiteHeader() {
  return (
    <>
      <a className="gr-skip gr-button" href="#main">Skip to content</a>
      <header className="site-header" data-review-anchor="header" data-review-label="Site header">
        <div className="gr-wrap site-header-inner">
          <a className="brand" href="/"><img src={`${assets}/logo.svg`} width="815" height="277" alt="GarageRemade home" /></a>
          <nav className="desktop-nav" aria-label="Main navigation">{navLinks}</nav>
          <a className="gr-button header-action" href="/consultation">Request a consultation</a>
          <details className="mobile-menu">
            <summary>Menu</summary>
            <nav aria-label="Main navigation">{navLinks}<a href="/consultation">Request a consultation</a></nav>
          </details>
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="marketing-footer gr-inverse" data-review-anchor="footer" data-review-label="Site footer">
      <div className="gr-wrap footer-grid">
        <div className="gr-stack"><p className="footer-brand">GarageRemade</p><p>Garage renovations across the Greater Toronto Area.</p></div>
        <div className="footer-links">
          <a href={`tel:${business.tel}`}>{business.phone}</a>
          <a href={`mailto:${business.email}`}>{business.email}</a>
          <address>{business.street}<br />{business.city}</address>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <a href="/consultation">Request a consultation</a><a href="/privacy">Privacy</a><a href="/admin">Site review</a>
        </nav>
      </div>
    </footer>
  );
}

export function PageIntro({ title, summary, children }: { title: string; summary: string; children?: ReactNode }) {
  return (
    <section className="page-intro gr-inverse" data-review-anchor="intro" data-review-label="Page introduction">
      <div className="gr-wrap gr-stack"><h1>{title}</h1><p className="gr-measure">{summary}</p>{children}</div>
    </section>
  );
}

export function ServiceTiles({ list = services }: { list?: readonly (typeof services)[number][] }) {
  return (
    <div className="service-grid">
      {list.map(({ slug, title, intro, image }) => (
        <a className={`service-tile gr-inverse${slug === 'garage-storage' ? ' service-tile--wall' : ''}`} href={`/services/${slug}`}
           data-review-anchor={`service-${slug}`} data-review-label={title} data-reveal key={slug}>
          <img src={`${assets}/${image}`} alt="" width="960" height="640" loading="lazy" decoding="async" />
          <div className="service-content"><h3>{title}</h3><p>{intro}</p></div>
          <span className="service-arrow" aria-hidden="true">↗</span>
        </a>
      ))}
    </div>
  );
}

export function ProcessSteps() {
  return (
    <ol className="gr-grid process-list">
      {processSteps.map(({ title, description }, index) => <li data-review-anchor={`step-${index + 1}`} data-review-label={title} key={title}><h3>{title}</h3><p>{description}</p></li>)}
    </ol>
  );
}

export function ConsultationBand({ service }: { service?: string }) {
  return (
    <section className="gr-section gr-section--muted" data-review-anchor="consultation-cta" data-review-label="Consultation call to action">
      <div className="gr-wrap consultation-band">
        <div className="gr-stack"><h2>What would make your garage work better?</h2><p>Tell us where you’re located and what you’d like room for.</p></div>
        <a className="gr-button" href={service ? `/consultation?service=${service}` : '/consultation'}>Request a consultation</a>
      </div>
    </section>
  );
}

export function GarageConcept() {
  return (
    <section className="gr-section gr-inverse garage-section" id="garage" aria-labelledby="garage-title" tabIndex={-1}
      data-review-anchor="garage" data-review-label="Interactive 3D garage">
      <div className="gr-wrap garage-grid">
        <div className="garage-copy gr-stack" data-reveal>
          <h2 id="garage-title">Explore a garage in 3D</h2>
          <p>See how the floor, fitted cabinetry and storage wall can work together in one layout.</p>
          <div id="garage-options" className="gr-row garage-options" role="group" aria-label="Highlight a feature" hidden>
            <button className="garage-option" type="button" data-part="floor" aria-pressed="true">Flooring</button>
            <button className="garage-option" type="button" data-part="cabinetry" aria-pressed="false">Cabinetry</button>
            <button className="garage-option" type="button" data-part="wall" aria-pressed="false">Wall storage</button>
          </div>
          <p id="garage-detail" className="garage-detail" role="status">A clear parking bay gives you room to park and unload.</p>
        </div>
        <figure className="garage-figure">
          <div className="garage-stage">
            <img id="garage-fallback" src={`${assets}/garage-concept.jpg`} width="1536" height="1024" loading="lazy" alt="Illustrative garage with floor coating, cabinets and wall storage" />
            <canvas id="garage-canvas" width="960" height="600" role="img" aria-label="Garage model with a clear parking bay, cabinets along the back and wall storage on the right" aria-describedby="garage-detail garage-view-state" hidden />
          </div>
          <figcaption className="garage-caption">
            <div className="gr-meta"><p>Illustrative garage layout</p><p id="garage-view-state" role="status" /></div>
            <div className="gr-row garage-controls" id="garage-controls" role="group" aria-label="Rotate garage view" hidden>
              <button className="garage-option" type="button" data-turn="-1" aria-label="Rotate left">←</button>
              <button className="garage-option" type="button" data-turn="0">Reset view</button>
              <button className="garage-option" type="button" data-turn="1" aria-label="Rotate right">→</button>
            </div>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
