import { NextResponse } from 'next/server';
import { sameOrigin } from '@/lib/http';
import { authClient } from '@/lib/supabase-server';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const client = await authClient({ writable: true });
  if (client) await client.auth.signOut({ scope: 'local' });
  return NextResponse.redirect(new URL('/admin', request.url), 303);
}
