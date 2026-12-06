interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

export function getCachedValue<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.value as T;
}

export function setCachedValue<T>(key: string, value: T, ttlSec: number): void {
  if (ttlSec <= 0) return;
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSec * 1000,
  });
}

export function clearCacheByPrefix(prefix: string): void {
  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
}

export class ApiFetchError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 0,
    public readonly isRateLimited: boolean = false
  ) {
    super(message);
    this.name = "ApiFetchError";
  }
}

export async function fetchJsonWithRetry<T>(
  url: string,
  options: {
    headers?: Record<string, string>;
    timeoutMs?: number;
    maxRetries?: number;
  } = {}
): Promise<{ data: T; rateLimitRemaining?: number }> {
  const timeoutMs = options.timeoutMs ?? 10000;
  const maxRetries = options.maxRetries ?? 2;

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": "GuruNEWS/1.0 (+https://news.webguruji.online)",
          ...options.headers,
        },
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });

      const remainingHeader = response.headers.get("x-ratelimit-remaining");
      const rateLimitRemaining = remainingHeader
        ? Number.parseInt(remainingHeader, 10)
        : undefined;

      if (response.status === 429) {
        throw new ApiFetchError("Upstream API rate limit exceeded (429)", 429, true);
      }

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        const err = new ApiFetchError(
          `Upstream API error ${response.status}: ${text.slice(0, 200)}`,
          response.status,
          false
        );
        if (response.status >= 500 && attempt < maxRetries) {
          lastError = err;
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
        throw err;
      }

      const data = (await response.json()) as T;
      return { data, rateLimitRemaining };
    } catch (err) {
      if (err instanceof ApiFetchError && !err.isRateLimited && err.statusCode < 500) {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
      }
    }
  }

  throw lastError ?? new ApiFetchError("Failed to fetch from upstream News API");
}
