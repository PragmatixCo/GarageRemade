import type { Metadata } from 'next';
import Script from 'next/script';
import { ConsultationBand, GarageConcept, ProcessSteps, ServiceTiles } from '@/components/marketing';
import { assets, services } from '@/lib/content';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default function Home() {
  return (
    <>
      <section className="hero gr-inverse" aria-labelledby="hero-title" data-review-anchor="hero" data-review-label="Homepage hero">
        <div className="hero-media" aria-hidden="true">
          <img src={`${assets}/garage-concept.jpg`} width="1536" height="1024" alt="" fetchPriority="high" />
          <video id="hero-video" data-src={`${assets}/garage-reel.mp4`} muted playsInline loop preload="none" tabIndex={-1} />
        </div>
        <div className="gr-wrap hero-inner">
          <div className="hero-copy gr-stack">
            <p className="hero-location">Garage renovations across the GTA</p>
            <h1 id="hero-title">Room to park.<br />Space to do more.</h1>
            <p>Make better use of your garage with durable flooring, practical storage and a layout planned around your home.</p>
            <div className="gr-row">
              <a className="gr-button" href="/consultation">Request a consultation</a>
              <a className="gr-button gr-button--outline" href="#services">Explore services <span aria-hidden="true">↓</span></a>
            </div>
          </div>
          <div className="hero-film gr-row">
            <p className="gr-meta">Illustrative garage concepts</p>
            <button id="hero-toggle" className="film-button" type="button" hidden><span className="film-icon" aria-hidden="true">▶</span><span id="hero-toggle-text">Play video</span></button>
            <p id="hero-status" className="gr-meta" role="status" />
          </div>
        </div>
      </section>
      <section className="gr-section" id="services" tabIndex={-1} aria-labelledby="services-title" data-review-anchor="services" data-review-label="Services overview">
        <div className="gr-wrap">
          <div className="section-intro gr-stack" data-reveal><h2 id="services-title">Build around what you need</h2><p>Improve one part of the garage or have one team coordinate the whole renovation.</p></div>
          <ServiceTiles list={services.slice(0, 3)} />
          <p className="section-action"><a className="gr-button gr-button--secondary" href="/services">See all services</a></p>
        </div>
      </section>
      <GarageConcept />
      <section className="gr-section" aria-labelledby="process-title" data-review-anchor="process" data-review-label="Renovation process">
        <div className="gr-wrap">
          <div className="section-intro gr-stack" data-reveal><h2 id="process-title">From walkthrough to handover</h2><p>Know what’s included, who to contact and what happens next.</p></div>
          <ProcessSteps />
          <p className="section-action"><a href="/process">How we work</a></p>
        </div>
      </section>
      <ConsultationBand />
      <Script src="/design-system/garage-viewer.js" strategy="afterInteractive" />
    </>
  );
}
