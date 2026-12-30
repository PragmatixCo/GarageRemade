import type { ReactNode } from 'react';
import Script from 'next/script';
import { SiteFooter, SiteHeader } from '@/components/marketing';
import { CampaignCapture } from '@/components/campaign';
import { ReviewLayer } from '@/components/review-layer';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} data-review-anchor="page" data-review-label="Page">{children}</main>
      <SiteFooter />
      <Script src="/design-system/preview.js" strategy="afterInteractive" />
      <CampaignCapture />
      <ReviewLayer />
    </>
  );
}
