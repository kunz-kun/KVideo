const DOUBAN_ORIGIN = 'https://movie.douban.com';
const UPSTREAM_TIMEOUT_MS = 10_000;

export async function fetchDoubanJson(
    endpoint: 'search_tags' | 'search_subjects',
    params: Record<string, string>,
) {
    const url = new URL(`/j/${endpoint}`, DOUBAN_ORIGIN);
    url.search = new URLSearchParams(params).toString();
    const signal = AbortSignal.timeout(UPSTREAM_TIMEOUT_MS);
    const response = await fetch(url, {
        headers: {
            'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
            Accept: 'application/json',
            Referer: `${DOUBAN_ORIGIN}/`,
        },
        cache: 'no-store',
        signal,
    });

    if (!response.ok) {
        throw new Error(`Douban API returned ${response.status}`);
    }

    return response.json();
}
