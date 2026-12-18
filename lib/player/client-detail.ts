'use client';

import { getProfileId } from '@/lib/store/auth-store';
import { settingsStore } from '@/lib/store/settings-store';
import { loadVideoDetail } from './detail-loader';

export function getConfiguredVideoSource(source: string, premium: boolean) {
  const settings = settingsStore.getSettings();
  const sources = premium ? settings.premiumSources : settings.sources;
  return sources.find(item => item.id === source);
}

export function requestVideoDetail(id: string, source: string, premium: boolean, refresh = false) {
  return loadVideoDetail(
    JSON.stringify([getProfileId(), premium]), id, source,
    getConfiguredVideoSource(source, premium), refresh,
  );
}

export function preloadPlayerDetail(href: string) {
  const params = new URL(href, window.location.origin).searchParams;
  const id = params.get('id');
  const source = params.get('source');
  if (id && source) {
    void requestVideoDetail(id, source, params.get('premium') === '1').catch(() => {});
  }
}
