'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { settingsStore } from '@/lib/store/settings-store';
import { requestVideoDetail, getConfiguredVideoSource } from '@/lib/player/client-detail';
import { DetailLoadError } from '@/lib/player/detail-loader';

interface VideoData {
  vod_id: string | number;
  vod_name: string;
  vod_pic?: string;
  vod_content?: string;
  vod_actor?: string;
  vod_director?: string;
  vod_year?: string;
  vod_area?: string;
  type_name?: string;
  episodes?: Array<{ name?: string; url: string }>;
}

interface UseVideoPlayerReturn {
  videoData: VideoData | null;
  loading: boolean;
  videoError: string;
  currentEpisode: number;
  playUrl: string;
  setCurrentEpisode: (index: number) => void;
  setPlayUrl: (url: string) => void;
  setVideoError: (error: string) => void;
  fetchVideoDetails: () => Promise<void>;
}

export function useVideoPlayer(
  videoId: string | null,
  source: string | null,
  episodeParam: string | null,
  isReversed: boolean = false,
  onSourceUnavailable?: () => void,
  isPremium = false,
): UseVideoPlayerReturn {
  const [videoData, setVideoData] = useState<VideoData | null>(null);
  // Initialize loading to true if we have the necessary params to start fetching
  const [loading, setLoading] = useState(!!(videoId && source));
  const [currentEpisode, setCurrentEpisode] = useState(0);
  const [playUrl, setPlayUrl] = useState('');
  const [videoError, setVideoError] = useState<string>('');

  // Refs to keep track of latest values for the fetch function without re-triggering it
  // This solves the stale closure problem while keeping fetchVideoDetails stable for the player
  const episodeParamRef = useRef(episodeParam);
  const isReversedRef = useRef(isReversed);
  const onSourceUnavailableRef = useRef(onSourceUnavailable);

  useEffect(() => {
    episodeParamRef.current = episodeParam;
  }, [episodeParam]);

  useEffect(() => {
    isReversedRef.current = isReversed;
  }, [isReversed]);

  useEffect(() => {
    onSourceUnavailableRef.current = onSourceUnavailable;
  }, [onSourceUnavailable]);



  const requestVersion = useRef(0);
  const fetchDetails = useCallback(async (refresh = false) => {
    if (!videoId || !source) return;
    const version = ++requestVersion.current;
    setVideoError('');
    setLoading(true);
    try {
      const detail = await requestVideoDetail(videoId, source, isPremium, refresh);
      if (version !== requestVersion.current) return;
      if (detail.episodes?.length) {
        setVideoData(detail);
        const defaultIndex = isReversedRef.current ? detail.episodes.length - 1 : 0;
        const index = episodeParamRef.current ? parseInt(episodeParamRef.current, 10) : defaultIndex;
        const validIndex = index >= 0 && index < detail.episodes.length ? index : defaultIndex;
        setCurrentEpisode(validIndex);
        setPlayUrl(detail.episodes[validIndex].url);
      } else {
        setVideoData(null);
        setPlayUrl('');
        setVideoError('该来源没有可播放的剧集');
        onSourceUnavailableRef.current?.();
      }
    } catch (error) {
      if (version !== requestVersion.current) return;
      setVideoData(null);
      setPlayUrl('');
      const message = error instanceof Error ? error.message : '加载视频详情失败。';
      setVideoError(error instanceof Error && error.name === 'AbortError' ? '片源连接超时，请尝试其他来源' : message);
      if (!(error instanceof DetailLoadError) || [400, 404, 502, 504].includes(error.status)) {
        onSourceUnavailableRef.current?.();
      }
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [videoId, source, isPremium]);

  const fetchVideoDetails = useCallback(() => fetchDetails(true), [fetchDetails]);

  // Retry only when the previously missing source configuration becomes available.
  useEffect(() => {
    if (!videoId || !source || !videoError || getConfiguredVideoSource(source, isPremium)) return;
    const unsubscribe = settingsStore.subscribe(() => {
      if (getConfiguredVideoSource(source, isPremium)) {
        unsubscribe();
        void fetchDetails(true);
      }
    });
    return unsubscribe;
  }, [videoId, source, isPremium, videoError, fetchDetails]);

  // Sync state from params if they change externally (e.g. back/forward navigation)
  useEffect(() => {
    if (videoData?.episodes && episodeParam !== null) {
      const index = parseInt(episodeParam, 10);
      if (!isNaN(index) && index >= 0 && index < videoData.episodes.length) {
        if (index !== currentEpisode) {
          setCurrentEpisode(index);
          setPlayUrl(videoData.episodes[index].url);
        }
      }
    }
  }, [episodeParam, videoData, currentEpisode]);

  useEffect(() => {
    if (videoId && source) {
      // Reset state when source changes to ensure clean fetch
      setVideoData(null);
      setCurrentEpisode(0);
      setPlayUrl('');
      void fetchDetails();
    }
    return () => { requestVersion.current++; };
  }, [videoId, source, fetchDetails]);

  return {
    videoData,
    loading,
    videoError,
    currentEpisode,
    playUrl,
    setCurrentEpisode,
    setPlayUrl,
    setVideoError,
    fetchVideoDetails,
  };
}
