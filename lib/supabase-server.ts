import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { authCookieOptions } from '@/lib/supabase-cookies';

export async function authClient({ writable = false } = {}) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const store = await cookies();
  return createServerClient(url, key, {
    cookieOptions: authCookieOptions(),
    cookies: {
      getAll: () => store.getAll(),
      setAll: (items) => {
        if (writable) for (const { name, value, options } of items) store.set(name, value, options);
      },
    },
  });
}

export async function reviewAccess(writable = false) {
  const client = await authClient({ writable });
  if (!client) return { level: 'unconfigured' } as const;
  const { data } = await client.auth.getClaims();
  if (!data?.claims.sub) return { level: 'anonymous' } as const;
  const { data: allowed, error } = await client.rpc('garageremade_can_review');
  if (error) return { level: 'unavailable' } as const;
  if (allowed !== true) return { level: 'denied' } as const;
  return { level: 'reviewer', client, email: data.claims.email } as const;
}

export function consultationStore() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
