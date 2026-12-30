import type { CookieOptions } from '@supabase/ssr';

export function authCookieOptions(): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', secure: process.env.VERCEL === '1' || Boolean(process.env.APP_ORIGIN?.startsWith('https://')) };
}
