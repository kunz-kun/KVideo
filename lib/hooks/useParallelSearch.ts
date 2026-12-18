'use client';

import { useCallback } from 'react';
import { sortVideos } from '@/lib/utils/sort';
import type { SortOption } from '@/lib/store/settings-store';
import type { Video, VideoSource, SourceBadge } from '@/lib/types';
import { useSearchState } from './useSearchState';
import { useSearchAction } from './useSearchAction';
import type { SearchCache, SearchPagination } from './useSearchCache';

interface ParallelSearchResult {
  loading: boolean;
  error: string | null;
  results: Video[];
  availableSources: SourceBadge[];
  completedSources: number;
  totalSources: number;
  totalVideosFound: number;
  performSearch: (query: string, sources?: any[], sortBy?: SortOption) => Promise<void>;
  resetSearch: () => void;
  cancelSearch: () => void;
  loadCachedResults: (cache: SearchCache, sources: VideoSource[], sortBy: SortOption) => void;
  applySorting: (sortBy: SortOption) => void;
  loadMore: () => Promise<void>;
  hasMore: boolean;
  loadingMore: boolean;
  loadMoreFailed: boolean;
}

export function useParallelSearch(
  onCacheUpdate: (query: string, results: Video[], sources: SourceBadge[], pagination: SearchPagination) => void,
  onUrlUpdate: (query: string) => void
): ParallelSearchResult {
  const state = useSearchState();
  const {
    loading,
    error,
    results,
    availableSources,
    completedSources,
    totalSources,
    totalVideosFound,
    currentPage,
    maxPageCount,
    loadingMore,
    loadMoreFailed,
    setResults,
    setAvailableSources,
    setTotalVideosFound,
    setCurrentPage,
    setMaxPageCount,
    resetState,
  } = state;

  const { performSearch, loadMore: loadMoreAction, cancelSearch, preparePagination } = useSearchAction({
    state,
    onCacheUpdate,
    onUrlUpdate,
  });

  const hasMore = currentPage < maxPageCount;

  /**
   * Reset search state
   */
  const resetSearch = useCallback(() => {
    cancelSearch();
    resetState();
  }, [cancelSearch, resetState]);

  /**
   * Load cached results
   */
  const loadCachedResults = useCallback((cache: SearchCache, sources: VideoSource[], sortBy: SortOption) => {
    setResults(cache.results);
    setAvailableSources(cache.availableSources);
    setTotalVideosFound(cache.results.length);
    if (cache.pagination && sources.length > 0) {
      preparePagination(cache.query, sources, sortBy);
      setCurrentPage(cache.pagination.page);
      setMaxPageCount(cache.pagination.maxPageCount);
    }
  }, [preparePagination, setResults, setAvailableSources, setTotalVideosFound, setCurrentPage, setMaxPageCount]);

  /**
   * Apply sorting to current results
   */
  const applySorting = useCallback((sortBy: SortOption) => {
    setResults((currentResults) => sortVideos(currentResults, sortBy));
  }, [setResults]);

  return {
    loading,
    error,
    results,
    availableSources,
    completedSources,
    totalSources,
    totalVideosFound,
    performSearch,
    resetSearch,
    cancelSearch,
    loadCachedResults,
    applySorting,
    loadMore: loadMoreAction,
    hasMore,
    loadingMore,
    loadMoreFailed,
  };
}

