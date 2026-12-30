import type { Metadata } from 'next';
import Script from 'next/script';
import { notFound, redirect } from 'next/navigation';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { reviewAccess } from '@/lib/supabase-server';

export const metadata: Metadata = { title: 'Stage 1 design review', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function DesignReview({ params }: { params: Promise<{ sample?: string[] }> }) {
  const { sample = [] } = await params;
  if (sample.length > 1 || (sample.length === 1 && sample[0] !== 'foundations')) notFound();
  if ((await reviewAccess()).level !== 'reviewer') redirect('/admin');
  const foundations = sample[0] === 'foundations';
  const file = foundations ? 'styles.html' : 'index.html';
  // These files are the checked-in design specimens. The review route never accepts HTML from a request.
  const source = await readFile(join(process.cwd(), 'design-system', file), 'utf8');
  const contents = source.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  if (!contents) throw new Error(`Missing main content in the design specimen ${file}`);
  const html = contents
    .replaceAll('./assets/', '/design-system/assets/')
    .replaceAll('./index.html', '/design-review');
  return (
    <>
      <div className="gr-wrap gr-row specimen-navigation" data-review-anchor="design-nav" data-review-label="Specimen navigation">
        <a href="/admin">Back to site review</a>
        <a href={foundations ? '/design-review' : '/design-review/foundations'}>{foundations ? 'Stage 1 homepage specimen' : 'Colours and buttons'}</a>
      </div>
      <div className={foundations ? 'gr-section' : undefined} dangerouslySetInnerHTML={{ __html: html }} />
      {!foundations && <Script src="/design-system/garage-viewer.js" strategy="afterInteractive" />}
    </>
  );
}
