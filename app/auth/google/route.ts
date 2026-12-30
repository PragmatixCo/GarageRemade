import { NextResponse } from 'next/server';
import { sameOrigin } from '@/lib/http';
import { authClient } from '@/lib/supabase-server';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const admin = new URL('/admin', request.url);
  const client = await authClient({ writable: true });
  if (!client) return NextResponse.redirect(admin, 303);
  const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: {
    redirectTo: new URL('/auth/callback', request.url).href,
    skipBrowserRedirect: true,
  } });
  if (!error && data.url) return NextResponse.redirect(data.url, 303);
  admin.searchParams.set('notice', 'signin');
  return NextResponse.redirect(admin, 303);
}
