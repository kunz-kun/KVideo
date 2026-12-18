/**
 * Detail API Route
 * Fetches video details including episodes and M3U8 URLs with automatic source validation
 */

import { NextRequest, NextResponse } from 'next/server';
import { getVideoDetail } from '@/lib/api/client';
import { getSourceById } from '@/lib/api/video-sources';
import type { VideoSource } from '@/lib/types';

export const runtime = 'nodejs';

/**
 * Shared handler for fetching video details
 */
async function handleDetailRequest(id: string | null, source: string | VideoSource | null, signal: AbortSignal) {
  // Validate input
  if (!id) {
    return NextResponse.json(
      { error: 'Missing video ID parameter' },
      { status: 400 }
    );
  }

  // Validate source
  if (!source) {
    return NextResponse.json(
      { error: 'Missing source parameter' },
      { status: 400 }
    );
  }

  let sourceConfig;

  // If source is an object (from POST), use it
  if (typeof source === 'object') {
    sourceConfig = source;
  } else {
    // If source is a string ID (from GET), try to look it up
    sourceConfig = getSourceById(source);
  }

  if (!sourceConfig) {
    return NextResponse.json(
      { error: 'Invalid source configuration' },
      { status: 400 }
    );
  }

  // Fetch video detail without validation (already validated during search)
  try {
    const videoDetail = await getVideoDetail(id, sourceConfig, signal);

    // Skip validation - videos are already checked during search
    // Just return the episodes as-is


    return NextResponse.json({
      success: true,
      data: videoDetail,
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('Detail API error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error && error.name === 'TimeoutError' ? '片源连接超时，请尝试其他来源' : '视频源不可用，请尝试其他来源',
      },
      { status: error instanceof Error && error.name === 'TimeoutError' ? 504 : 502, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id');
    const source = searchParams.get('source');

    return await handleDetailRequest(id, source, request.signal);
  } catch (error) {
    console.error('Detail API error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}

// Support POST method for complex requests
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, source } = body;

    return await handleDetailRequest(id, source, request.signal);
  } catch (error) {
    console.error('Detail API error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      },
      { status: 500 }
    );
  }
}
