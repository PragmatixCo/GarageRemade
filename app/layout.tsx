import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { siteUrl } from '@/lib/content';
import './site.css';

const index = process.env.VERCEL_ENV === 'production' && process.env.ALLOW_SEARCH_INDEXING === 'true';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'GarageRemade | Garage renovations across the GTA', template: '%s | GarageRemade' },
  description: 'Make your garage easier to park in, organise and use. GarageRemade handles flooring, storage, cabinets and coordinated garage renovations across the GTA.',
  robots: { index, follow: index },
  openGraph: { siteName: 'GarageRemade', locale: 'en_CA', type: 'website', images: ['/design-system/assets/garage-concept.jpg'] },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-CA">
      <head>
        <link rel="stylesheet" href="/design-system/components.css" />
        <link rel="stylesheet" href="/design-system/preview.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
