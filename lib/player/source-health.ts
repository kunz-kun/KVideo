import { getProfileId } from '@/lib/store/auth-store';

interface Health { startupMs?: number; failures: number; updatedAt: number }
const recent = new Map<string, Health>();
const TTL_MS = 30 * 60_000;
const keyFor = (source: string, premium: boolean) => JSON.stringify([getProfileId(), premium, source]);

export function recordSourcePlayback(source: string, premium: boolean, startupMs?: number) {
  if (!source) return;
  const key = keyFor(source, premium);
  const previous = recent.get(key);
  const old = previous && Date.now() - previous.updatedAt < TTL_MS ? previous : undefined;
  const success = typeof startupMs === 'number' && Number.isFinite(startupMs) && startupMs >= 0;
  recent.set(key, {
    updatedAt: Date.now(),
    startupMs: success ? (old?.startupMs === undefined ? startupMs : old.startupMs * 0.65 + startupMs * 0.35) : old?.startupMs,
    failures: success ? 0 : Math.min(3, (old?.failures ?? 0) + 1),
  });
  if (recent.size > 128) recent.delete(recent.keys().next().value!);
}

export function sourcePlaybackScore(source: string, latency: number | undefined, premium: boolean): number {
  const apiEstimate = (latency ?? 2500) + 1500;
  const health = recent.get(keyFor(source, premium));
  if (!health || Date.now() - health.updatedAt >= TTL_MS) return apiEstimate;
  return (health.startupMs ?? apiEstimate) + health.failures * 6000;
}
