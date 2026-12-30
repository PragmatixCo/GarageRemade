'use client';

import { useEffect } from 'react';
import { parseCampaign } from '@/lib/inputs';

const storageKey = 'garage-remade-campaign';

export function CampaignCapture() {
  useEffect(() => {
    const campaign = parseCampaign(new URLSearchParams(location.search));
    if (Object.keys(campaign).length) {
      try { sessionStorage.setItem(storageKey, JSON.stringify(campaign)); } catch { /* Storage may be unavailable. */ }
    }
  }, []);
  return null;
}

export function currentCampaign() {
  const direct = parseCampaign(new URLSearchParams(location.search));
  if (Object.keys(direct).length) return direct;
  try {
    const previous: Record<string, string> = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
    return parseCampaign(new URLSearchParams(previous));
  } catch {
    return {};
  }
}
