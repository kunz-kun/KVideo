import type { VideoDetail, VideoSource } from '@/lib/types';

const DETAIL_TTL_MS = 60_000;
const MAX_ENTRIES = 32;

export class DetailLoadError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'DetailLoadError';
  }
}

export function createDetailLoader(
  fetcher: typeof fetch = (...args) => fetch(...args),
  now = Date.now,
) {
  const cache = new Map<string, { data: VideoDetail; expires: number }>();
  const pending = new Map<string, Promise<VideoDetail>>();

  return async (
    profileId: string, id: string, source: string, config?: VideoSource, refresh = false,
  ): Promise<VideoDetail> => {
    // Separate users and configuration revisions; never store URLs or source credentials on disk.
    const key = JSON.stringify([profileId, id, source, config]);
    const active = pending.get(key);
    if (active) return active;
    const cached = cache.get(key);
    if (!refresh && cached && cached.expires > now()) return cached.data;
    cache.delete(key);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14_000);
    const request = (async () => {
      const query = new URLSearchParams({ id, source });
      const response = await fetcher(config ? '/api/detail' : `/api/detail?${query}`, {
        ...(config ? {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, source: config }),
        } : {}),
        signal: controller.signal,
        cache: 'no-store',
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.data) {
        throw new DetailLoadError(data.error || '加载视频详情失败', response.status);
      }
      const detail = data.data as VideoDetail;
      // Do not cache unavailable or empty results; signed episode links may expire.
      if (detail.episodes?.length) {
        cache.set(key, { data: detail, expires: now() + DETAIL_TTL_MS });
        for (const [entry, value] of cache) {
          if (value.expires <= now() || cache.size > MAX_ENTRIES) cache.delete(entry);
        }
      }
      return detail;
    })();
    pending.set(key, request);
    try {
      return await request;
    } finally {
      clearTimeout(timer);
      pending.delete(key);
    }
  };
}

export const loadVideoDetail = createDetailLoader();
