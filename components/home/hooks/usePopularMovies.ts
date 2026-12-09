import { useCallback, useEffect, useRef, useState } from 'react';
import { useInfiniteScroll } from '@/lib/hooks/useInfiniteScroll';

interface DoubanMovie {
    id: string;
    title: string;
    cover: string;
    rate: string;
    url: string;
}

const PAGE_LIMIT = 20;

export function usePopularMovies(tag: string, contentType: 'movie' | 'tv') {
    const [movies, setMovies] = useState<DoubanMovie[]>([]);
    const [loading, setLoading] = useState(true);
    const [hasMore, setHasMore] = useState(true);
    const [page, setPage] = useState(-1);
    const [loadFailed, setLoadFailed] = useState(false);
    const activeRequest = useRef<AbortController | null>(null);

    const loadPage = useCallback(async (nextPage: number) => {
        if (activeRequest.current) return;

        const controller = new AbortController();
        activeRequest.current = controller;
        setLoading(true);
        setLoadFailed(false);

        try {
            const params = new URLSearchParams({
                type: contentType,
                tag,
                page_limit: String(PAGE_LIMIT),
                page_start: String(nextPage * PAGE_LIMIT),
            });
            const response = await fetch(`/api/douban/recommend?${params}`, {
                signal: controller.signal,
            });
            if (!response.ok) throw new Error(`Failed to fetch recommendations: ${response.status}`);

            const { subjects } = await response.json();
            if (!Array.isArray(subjects)) throw new Error('Invalid recommendations');
            if (controller.signal.aborted) return;

            setMovies(previous => nextPage === 0 ? subjects : [...previous, ...subjects]);
            setHasMore(subjects.length === PAGE_LIMIT);
            setPage(nextPage);
        } catch {
            if (!controller.signal.aborted) setLoadFailed(true);
        } finally {
            if (activeRequest.current === controller) {
                activeRequest.current = null;
                setLoading(false);
            }
        }
    }, [tag, contentType]);

    useEffect(() => {
        void loadPage(0);
        return () => {
            activeRequest.current?.abort();
            activeRequest.current = null;
        };
    }, [loadPage]);

    const canLoadMore = hasMore && !loadFailed;
    const { prefetchRef, loadMoreRef } = useInfiniteScroll({
        hasMore: canLoadMore,
        loading,
        page,
        onLoadMore: loadPage,
    });

    return {
        movies,
        loading,
        hasMore: canLoadMore,
        prefetchRef,
        loadMoreRef,
        retry: loadFailed ? () => void loadPage(page + 1) : undefined,
    };
}
