import test from 'node:test';
import assert from 'node:assert/strict';
import { createDetailLoader, DetailLoadError } from '@/lib/player/detail-loader';
import { getVideoDetail } from '@/lib/api/detail-api';
import { recordSourcePlayback, sourcePlaybackScore } from '@/lib/player/source-health';
import { isEdgeOneDeployment, shouldEnableVercelAnalytics } from '@/lib/config/deployment';
import type { VideoSource } from '@/lib/types';

const source: VideoSource = { id: 'fixture', name: 'fixture', baseUrl: 'https://example.com', searchPath: '/', detailPath: '/' };
const detail = { vod_id: '1', vod_name: 'fixture', episodes: [{ name: 'one', url: 'https://example.com/one.m3u8', index: 0 }] };

test('click preloading and player navigation deduplicate the same in-flight detail', async () => {
  let calls = 0;
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  const loader = createDetailLoader(async () => { calls++; await delayed; return Response.json({ success: true, data: detail }); });
  const a = loader('profile-a', '1', source.id, source);
  const b = loader('profile-a', '1', source.id, source);
  assert.equal(calls, 1);
  release();
  assert.deepEqual(await a, await b);
  await loader('profile-a', '1', source.id, source);
  assert.equal(calls, 1);
});

test('detail TTL, source config and profile are isolated; explicit retry refreshes', async () => {
  let calls = 0;
  let time = 0;
  const loader = createDetailLoader(async () => { calls++; return Response.json({ success: true, data: detail }); }, () => time);
  await loader('profile-a', '1', source.id, source);
  await loader('profile-a', '1', source.id, source);
  await loader('profile-b', '1', source.id, source);
  await loader('profile-a', '1', source.id, { ...source, detailPath: '/other' });
  await loader('profile-a', '1', source.id, source, true);
  assert.equal(calls, 4);
  time += 60_001;
  await loader('profile-a', '1', source.id, source);
  assert.equal(calls, 5);
});

test('unsuccessful and empty detail responses are never cached', async () => {
  let calls = 0;
  const loader = createDetailLoader(async () => {
    calls++;
    return calls === 1
      ? Response.json({ error: 'upstream unavailable' }, { status: 502 })
      : Response.json({ success: true, data: { ...detail, episodes: [] } });
  });
  await assert.rejects(loader('profile-a', '1', source.id, source), DetailLoadError);
  await loader('profile-a', '1', source.id, source);
  await loader('profile-a', '1', source.id, source);
  assert.equal(calls, 3);
});

test('detail source fetch retries a transient error only once', async (context) => {
  let calls = 0;
  context.mock.method(globalThis, 'fetch', async () => {
    calls++;
    return calls === 1 ? new Response(null, { status: 503 }) : Response.json({ code: 1, list: [{ ...detail, vod_play_from: 'm3u8', vod_play_url: 'one$https://example.com/one.m3u8' }] });
  });
  const video = await getVideoDetail('1', source);
  assert.equal(video.episodes[0].url, detail.episodes[0].url);
  assert.equal(calls, 2);
});

test('permanent upstream error is not retried', async (context) => {
  let calls = 0;
  context.mock.method(globalThis, 'fetch', async () => { calls++; return new Response(null, { status: 404 }); });
  await assert.rejects(getVideoDetail('1', source));
  assert.equal(calls, 1);
});

test('cancellation propagates through reading the upstream JSON body', async (context) => {
  const abort = new AbortController();
  context.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    return new Response(new ReadableStream({
      start(controller) { init.signal?.addEventListener('abort', () => controller.error(init.signal?.reason)); }
    }));
  });
  const request = getVideoDetail('1', source, abort.signal);
  abort.abort();
  await assert.rejects(request, { name: 'AbortError' });
});

test('observed slow or failed startup changes ranking; normal and premium are isolated', () => {
  assert.ok(sourcePlaybackScore('fast-api', 50, false) < sourcePlaybackScore('slow-api', 500, false));
  recordSourcePlayback('fast-api', false, 9000);
  recordSourcePlayback('slow-api', false, 900);
  assert.ok(sourcePlaybackScore('slow-api', 500, false) < sourcePlaybackScore('fast-api', 50, false));
  recordSourcePlayback('slow-api', false);
  assert.ok(sourcePlaybackScore('slow-api', 500, false) > 6000);
  assert.equal(sourcePlaybackScore('slow-api', 500, true), 2000);
});

test('EdgeOne marker identifies the managed adapter even with Vercel-compatible env', () => {
  const env = { NEXT_PUBLIC_KVIDEO_MANAGED_PROVIDER: 'edgeone', VERCEL: '1' };
  assert.equal(isEdgeOneDeployment(env), true);
  assert.equal(isEdgeOneDeployment({}), false);
  assert.equal(shouldEnableVercelAnalytics(env), false);
});
