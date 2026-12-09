import { NextResponse } from 'next/server';
import { fetchDoubanJson } from '@/lib/server/douban';

export const runtime = 'nodejs';
export const preferredRegion = 'iad1';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') === 'tv' ? 'tv' : 'movie';
    const tag = searchParams.get('tag') || '热门';
    const pageLimit = searchParams.get('page_limit') || '20';
    const pageStart = searchParams.get('page_start') || '0';

    try {
        const data = await fetchDoubanJson('search_subjects', {
            type,
            tag,
            sort: 'recommend',
            page_limit: pageLimit,
            page_start: pageStart,
        });

        if (!Array.isArray(data?.subjects)) {
            throw new Error('Invalid Douban recommendations');
        }

        const subjects = data.subjects.map((item: { cover?: string }) => ({
            ...item,
            cover: item.cover ? `/api/douban/image?url=${encodeURIComponent(item.cover)}` : item.cover,
        }));

        return NextResponse.json({ ...data, subjects }, {
            headers: { 'Vercel-CDN-Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
        });
    } catch (error) {
        console.error('Douban API error:', error);
        return NextResponse.json(
            { subjects: [], error: 'Failed to fetch recommendations' },
            { status: 502, headers: { 'Cache-Control': 'no-store' } },
        );
    }
}
