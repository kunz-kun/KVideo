// Douban's imgN.doubanio.com hosts mirror the same paths but use different
// network routes. Some routes are unreachable from overseas deployments, so a
// failed request can retry the same path through known reachable mirrors.
const DOUBAN_IMAGE_HOSTS = [
  'img9.doubanio.com',
  'img3.doubanio.com',
  'img2.doubanio.com',
];

export function parseDoubanImageUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.origin !== `https://${parsed.hostname}` ||
      parsed.username ||
      parsed.password ||
      !/^img\d+\.doubanio\.com$/.test(parsed.hostname)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildDoubanImageCandidates(rawUrl: string): string[] {
  const parsed = parseDoubanImageUrl(rawUrl);
  if (!parsed) return [];

  const candidates = [parsed.toString()];
  for (const host of DOUBAN_IMAGE_HOSTS) {
    if (host === parsed.hostname) continue;
    const alternate = new URL(parsed.toString());
    alternate.hostname = host;
    candidates.push(alternate.toString());
  }
  return candidates;
}
