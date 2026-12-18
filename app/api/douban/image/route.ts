import { NextResponse } from 'next/server';
import { buildDoubanImageCandidates, parseDoubanImageUrl } from '@/lib/server/douban-image';

export const runtime = 'nodejs';
export const preferredRegion = 'iad1';

const TOTAL_TIMEOUT_MS = 12_000;
const MIRROR_TIMEOUT_MS = 5_500;

const REQUEST_HEADERS = {
    'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    Accept: 'image/jpeg,image/png,image/gif,*/*;q=0.8',
    Referer: 'https://movie.douban.com/',
};

async function fetchPoster(url: string, signal: AbortSignal): Promise<Response> {
    const options = { headers: REQUEST_HEADERS, redirect: 'manual', signal } as const;
    const response = await fetch(url, options);
    if (response.status < 300 || response.status >= 400) return response;

    const location = response.headers.get('location');
    await response.body?.cancel();
    const target = location && parseDoubanImageUrl(new URL(location, url).toString());
    if (!target) throw new Error('Invalid Douban image redirect');
    return fetch(target.toString(), options);
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const imageUrl = searchParams.get('url');

    if (!imageUrl) {
        return NextResponse.json({ error: 'Missing image URL' }, { status: 400 });
    }

    const candidates = buildDoubanImageCandidates(imageUrl);
    if (candidates.length === 0) {
        return NextResponse.json({ error: 'Invalid Douban image URL' }, { status: 400 });
    }

    const deadline = Date.now() + TOTAL_TIMEOUT_MS;
    for (const candidate of candidates) {
        const remaining = deadline - Date.now();
        if (remaining <= 0) break;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), Math.min(remaining, MIRROR_TIMEOUT_MS));
        try {
            const imageResponse = await fetchPoster(candidate, controller.signal);
            const contentType = imageResponse.headers.get('content-type') || '';
            if (!imageResponse.ok || !imageResponse.body ||
                !/^image\/(jpeg|png|gif|webp|avif)(?:;|$)/i.test(contentType)) {
                await imageResponse.body?.cancel();
                continue;
            }

            const image = await imageResponse.arrayBuffer();
            return new Response(image, {
                headers: {
                    'Content-Type': contentType,
                    'Cache-Control': 'public, max-age=15720000, s-maxage=15720000',
                },
            });
        } catch {
            // Try the next mirror within the same request budget.
            continue;
        } finally {
            clearTimeout(timeout);
        }
    }

    return NextResponse.json({ error: 'Error fetching image' }, {
        status: 502,
        headers: { 'Cache-Control': 'no-store' },
    });
}
