import { useState, useRef, useCallback } from 'react';
import { Video, SourceBadge } from '@/lib/types';

export function useSearchState() {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [results, setResults] = useState<Video[]>([]);
    const [availableSources, setAvailableSources] = useState<SourceBadge[]>([]);
    const [completedSources, setCompletedSources] = useState(0);
    const [totalSources, setTotalSources] = useState(0);
    const [totalVideosFound, setTotalVideosFound] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [maxPageCount, setMaxPageCount] = useState(1);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreFailed, setLoadMoreFailed] = useState(false);
    const currentQueryRef = useRef<string>('');

    const resetState = useCallback(() => {
        setError(null);
        setLoading(false);
        setResults([]);
        setAvailableSources([]);
        setCompletedSources(0);
        setTotalSources(0);
        setTotalVideosFound(0);
        setCurrentPage(1);
        setMaxPageCount(1);
        setLoadingMore(false);
        setLoadMoreFailed(false);
        currentQueryRef.current = '';
    }, []);

    const startSearch = useCallback((query: string) => {
        setError(null);
        setLoading(true);
        setResults([]);
        setAvailableSources([]);
        setCompletedSources(0);
        setTotalSources(0);
        setTotalVideosFound(0);
        setCurrentPage(1);
        setMaxPageCount(1);
        setLoadingMore(false);
        setLoadMoreFailed(false);
        currentQueryRef.current = query;
    }, []);

    return {
        error,
        setError,
        loading,
        setLoading,
        results,
        setResults,
        availableSources,
        setAvailableSources,
        completedSources,
        setCompletedSources,
        totalSources,
        setTotalSources,
        totalVideosFound,
        setTotalVideosFound,
        currentPage,
        setCurrentPage,
        maxPageCount,
        setMaxPageCount,
        loadingMore,
        setLoadingMore,
        loadMoreFailed,
        setLoadMoreFailed,
        currentQueryRef,
        resetState,
        startSearch,
    };
}
