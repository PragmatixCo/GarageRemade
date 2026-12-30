import type { Metadata } from 'next';
import { PageIntro, SiteHeader } from '@/components/marketing';
import { AdminReviewGuard, ReviewSignOut } from '@/components/review-sign-out';
import { validReviewPath } from '@/lib/inputs';
import { pinFields, reviewOffset, reviewPageSize, type ReviewPin } from '@/lib/review-types';
import { reviewAccess } from '@/lib/supabase-server';

export const metadata: Metadata = { title: 'Private site review', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; offset?: string }> }) {
  const parameters = await searchParams;
  const notice = parameters.notice;
  const offset = reviewOffset(parameters.offset);
  const access = await reviewAccess();
  let pins: ReviewPin[] = [];
  let unavailable = false;
  let hasNext = false;
  if (access.level === 'reviewer') {
    const { data, error } = await access.client.from('garageremade_review_pins').select(pinFields)
      .order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + reviewPageSize);
    pins = data?.slice(0, reviewPageSize) ?? [];
    hasNext = (data?.length ?? 0) > reviewPageSize;
    unavailable = Boolean(error);
  }
  return (
    <>
      <SiteHeader />
      {notice === 'signed-out' && <ReviewSignOut />}
      <main id="main" tabIndex={-1}>
        <PageIntro title="Private site review" summary="Pin comments to the website and review the notes you want addressed." />
        <section className="gr-section"><div className="gr-wrap gr-stack">
          {notice === 'signout-error' && <p role="alert">Sign-out could not be confirmed. Please try again.</p>}
          {access.level === 'unconfigured' && <p>Site review is unavailable until the GarageRemade Supabase project is connected.</p>}
          {access.level === 'unavailable' && <p>The review service is temporarily unavailable. Try again after the database setup is complete.</p>}
          {access.level === 'denied' && <p>This Google account doesn’t have access to GarageRemade site review.</p>}
          {access.level === 'anonymous' && <>
            {notice === 'signin' && <p role="alert">Google sign-in could not be completed. Please try again.</p>}
            <form method="post" action="/auth/google"><button className="gr-button" type="submit">Continue with Google</button></form>
          </>}
          {access.level === 'reviewer' && <AdminReviewGuard>
            <div className="gr-row admin-actions">
              <a className="gr-button" href="/?review=on">Turn on page comments</a>
              <a className="gr-button gr-button--secondary" href="/design-review?review=on">Review the Stage 1 design</a>
              <form method="post" action="/auth/sign-out"><button className="gr-button gr-button--secondary" type="submit">Sign out</button></form>
            </div>
            <h2>Website comments</h2>
            {unavailable && <p role="alert">The comments could not be loaded.</p>}
            {!unavailable && !pins.length && <p>No comments yet.</p>}
            {pins.length > 0 && <ul className="admin-comments">
              {pins.filter((pin) => validReviewPath(pin.path)).map((pin) => <li className="gr-card gr-stack" key={pin.id}>
                <p>{pin.body}</p>
                <p className="gr-meta">{pin.resolved_at ? 'Resolved' : 'Open'} · {pin.path} · {pin.anchor}</p>
                <a href={`${pin.path}?review=on&pin=${encodeURIComponent(pin.id)}`}>Open comment on page</a>
              </li>)}
            </ul>}
            {(offset > 0 || hasNext) && <nav className="gr-row" aria-label="Comment pages">
              {offset > 0 && <a href={`/admin?offset=${offset - reviewPageSize}`}>Newer comments</a>}
              {hasNext && <a href={`/admin?offset=${offset + reviewPageSize}`}>Older comments</a>}
            </nav>}
          </AdminReviewGuard>}
          {(access.level === 'denied' || access.level === 'unavailable') && <form method="post" action="/auth/sign-out"><button className="gr-button gr-button--secondary" type="submit">Sign out</button></form>}
          <a href="/">Back to GarageRemade</a>
        </div></section>
      </main>
    </>
  );
}
