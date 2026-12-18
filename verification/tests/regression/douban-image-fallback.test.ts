import assert from 'node:assert/strict';
import test from 'node:test';

import { GET } from '../../../app/api/douban/image/route';
import { buildDoubanImageCandidates } from '../../../lib/server/douban-image';

// GH-ISSUE: 37,176,179,190; GH-PR: 6,230,231

test('Douban image candidates preserve the path and try reachable mirrors', () => {
  const candidates = buildDoubanImageCandidates(
    'https://img1.doubanio.com/view/photo/s_ratio_poster/public/p123.webp?x=1',
  );

  assert.deepEqual(candidates, [
    'https://img1.doubanio.com/view/photo/s_ratio_poster/public/p123.webp?x=1',
    'https://img9.doubanio.com/view/photo/s_ratio_poster/public/p123.webp?x=1',
    'https://img3.doubanio.com/view/photo/s_ratio_poster/public/p123.webp?x=1',
    'https://img2.doubanio.com/view/photo/s_ratio_poster/public/p123.webp?x=1',
  ]);
});

test('image proxy rejects URLs outside the supported Douban HTTPS mirrors', async context => {
  const fetchMock = context.mock.method(globalThis, 'fetch', async () => new Response());
  for (const url of ['https://example.com/poster.jpg', 'not a url', 'http://img1.doubanio.com/poster.jpg']) {
    assert.deepEqual(buildDoubanImageCandidates(url), []);
    const response = await GET(new Request(`https://kvideo.test/api/douban/image?url=${encodeURIComponent(url)}`));
    assert.equal(response.status, 400);
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('image proxy falls back after a mirror network failure', async (context) => {
  const requested: string[] = [];

  context.mock.method(globalThis, 'fetch', async (input: string | URL | Request, options?: RequestInit) => {
    const url = input.toString();
    requested.push(url);
    assert.ok(options?.signal);
    assert.equal(options?.redirect, 'manual');

    if (url.includes('img1.doubanio.com')) {
      throw new TypeError('fetch failed');
    }

    return new Response('image-bytes', {
      status: 200,
      headers: { 'content-type': 'image/webp' },
    });
  });

  const target = encodeURIComponent('https://img1.doubanio.com/poster.webp');
  const response = await GET(new Request(`https://kvideo.test/api/douban/image?url=${target}`));

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'image/webp');
  assert.equal(await response.text(), 'image-bytes');
  assert.deepEqual(requested, [
    'https://img1.doubanio.com/poster.webp',
    'https://img9.doubanio.com/poster.webp',
  ]);
});
