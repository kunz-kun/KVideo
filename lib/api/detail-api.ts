import type {
    VideoSource,
    VideoDetail,
    ApiDetailResponse,
} from '@/lib/types';
import { withRetry } from './http-utils';
import { parseEpisodes } from './parsers';

/**
 * Get video detail from a single source
 */
export async function getVideoDetail(
    id: string | number,
    source: VideoSource,
    signal?: AbortSignal,
): Promise<VideoDetail> {
    const url = new URL(`${source.baseUrl}${source.detailPath}`);
    url.searchParams.set('ac', 'detail');
    url.searchParams.set('ids', id.toString());

    // A single deadline covers connection, retries and JSON body reads.
    const controller = new AbortController();
    const requestSignal = controller.signal;
    const timer = setTimeout(() => controller.abort(new DOMException('Detail timeout', 'TimeoutError')), 10_000);
    const onAbort = () => controller.abort(signal?.reason);
    if (signal?.aborted) onAbort();
    else signal?.addEventListener('abort', onAbort, { once: true });
    try {
        const data = await withRetry(async () => {
            if (requestSignal.aborted) throw requestSignal.reason;
            const res = await fetch(url.toString(), {
                method: 'GET',
                headers: { 'User-Agent': 'Mozilla/5.0', ...source.headers },
                signal: requestSignal,
                cache: 'no-store',
            });
            if (!res.ok) {
                // Retry only transient server errors, never permanent 4xx responses.
                const error = new Error(`HTTP ${res.status}: ${res.statusText}`);
                if (res.status < 500) error.name = 'AbortError';
                throw error;
            }
            return await res.json() as ApiDetailResponse;
        }, 1);

        if (data.code !== 1 && data.code !== 0) {
            throw new Error(data.msg || 'Invalid API response');
        }

        if (!data.list || data.list.length === 0) {
            throw new Error('Video not found');
        }

        const videoData = data.list[0];

        // Handle multiple sources (separated by $$$)
        const playFrom = (videoData.vod_play_from || '').split('$$$');
        const playUrls = (videoData.vod_play_url || '').split('$$$');

        // Find the best source (prioritize m3u8)
        let selectedIndex = 0;

        // Try to find a source that contains 'm3u8' in its name or code
        const m3u8Index = playFrom.findIndex(code => code.toLowerCase().includes('m3u8'));
        if (m3u8Index !== -1 && m3u8Index < playUrls.length) {
            selectedIndex = m3u8Index;
        }

        // Parse episodes from the selected source
        const episodes = parseEpisodes(playUrls[selectedIndex] || '');

        return {
            vod_id: videoData.vod_id,
            vod_name: videoData.vod_name,
            vod_pic: videoData.vod_pic,
            vod_remarks: videoData.vod_remarks,
            vod_year: videoData.vod_year,
            vod_area: videoData.vod_area,
            vod_actor: videoData.vod_actor,
            vod_director: videoData.vod_director,
            vod_content: videoData.vod_content,
            type_name: videoData.type_name,
            vod_lang: videoData.vod_lang,
            episodes,
            source: source.id,
            source_code: playFrom[selectedIndex] || '',
        };
    } catch (error) {
        console.error(`Detail fetch failed for source ${source.name}:`, error);
        if (requestSignal.aborted) throw requestSignal.reason;
        throw error instanceof Error && ['AbortError', 'TimeoutError'].includes(error.name)
            ? error
            : new Error('视频源不可用，请尝试其他来源');
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
    }
}
