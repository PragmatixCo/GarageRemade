'use client';

import { useEffect } from 'react';
import { reviewPreferenceKey } from '@/lib/review-types';

export function ReviewSignOut() {
  useEffect(() => {
    try { localStorage.removeItem(reviewPreferenceKey); } catch { /* Other tabs recheck on focus. */ }
    const url = new URL(location.href);
    url.searchParams.delete('notice');
    history.replaceState(history.state, '', url.href);
  }, []);
  return null;
}
