'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { reviewPreferenceKey, reviewSignOutKey } from '@/lib/review-types';

export function ReviewSignOut() {
  useEffect(() => {
    try {
      localStorage.removeItem(reviewPreferenceKey);
      localStorage.setItem(reviewSignOutKey, String(Date.now()));
    } catch { /* Other tabs recheck on focus. */ }
    const url = new URL(location.href);
    url.searchParams.delete('notice');
    history.replaceState(history.state, '', url.href);
  }, []);
  return null;
}

export function AdminReviewGuard({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'visible' | 'checking' | 'unavailable'>('visible');
  useEffect(() => {
    let controller: AbortController | null = null;
    async function check() {
      if (document.hidden) return;
      controller?.abort();
      const current = new AbortController();
      controller = current;
      setState('checking');
      try {
        const response = await fetch('/api/review?access=1', { cache: 'no-store', signal: current.signal });
        if (current.signal.aborted) return;
        if (response.status === 401 || response.status === 403) location.replace('/admin');
        else setState(response.ok ? 'visible' : 'unavailable');
      } catch { if (!current.signal.aborted) setState('unavailable'); }
    }
    function signedOut(event: StorageEvent) {
      if (event.key === reviewSignOutKey && event.newValue) {
        controller?.abort();
        setState('checking');
        location.replace('/admin');
      }
    }
    void check();
    window.addEventListener('storage', signedOut);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      controller?.abort();
      window.removeEventListener('storage', signedOut);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  if (state === 'visible') return children;
  if (state === 'checking') return <p role="status">Checking review access…</p>;
  return <p role="status">Review access is unavailable. <a href="/admin">Try again</a>.</p>;
}
