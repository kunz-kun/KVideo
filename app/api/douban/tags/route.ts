import { NextResponse } from 'next/server';
import { fetchDoubanJson } from '@/lib/server/douban';

export const runtime = 'nodejs';
export const preferredRegion = 'iad1';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') === 'tv' ? 'tv' : 'movie';

    try {
        const data = await fetchDoubanJson('search_tags', { type, source: 'index' });
        if (!Array.isArray(data?.tags)) {
            throw new Error('Invalid Douban tags');
        }

        return NextResponse.json(data, {
            headers: { 'Vercel-CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=86400' },
        });
    } catch (error) {
        console.error('Douban Tags API error:', error);
        return NextResponse.json(
            { tags: [], error: 'Failed to fetch tags' },
            { status: 502, headers: { 'Cache-Control': 'no-store' } },
        );
    }
}
