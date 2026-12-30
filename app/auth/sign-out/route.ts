import { NextResponse } from 'next/server';
import { publicOrigin, sameOrigin } from '@/lib/http';
import { authClient } from '@/lib/supabase-server';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const client = await authClient({ writable: true });
  const result = await client?.auth.signOut({ scope: 'local' });
  const destination = new URL('/admin', publicOrigin(request));
  destination.searchParams.set('notice', result?.error ? 'signout-error' : 'signed-out');
  return NextResponse.redirect(destination, 303);
}
