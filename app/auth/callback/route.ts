import { NextResponse } from 'next/server';
import { publicOrigin } from '@/lib/http';
import { authClient } from '@/lib/supabase-server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const destination = new URL('/admin', publicOrigin(request));
  const client = await authClient({ writable: true });
  if (!client || !code || (await client.auth.exchangeCodeForSession(code)).error) destination.searchParams.set('notice', 'signin');
  const response = NextResponse.redirect(destination, 303);
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
