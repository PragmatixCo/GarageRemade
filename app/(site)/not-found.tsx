import { PageIntro } from '@/components/marketing';

export default function NotFound() {
  return <PageIntro title="Page not found" summary="This page may have moved. Explore the services or return to the GarageRemade homepage."><div className="gr-row"><a className="gr-button" href="/services">Explore services</a><a className="gr-button gr-button--outline" href="/">Back to home</a></div></PageIntro>;
}
