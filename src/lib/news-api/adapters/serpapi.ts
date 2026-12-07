import { fetchJsonWithRetry } from "../http";
import type {
  NewsProviderAdapter,
  NormalizedArticle,
  ProviderFetchParams,
  ProviderFetchResult,
} from "../types";

interface SerpApiNewsItem {
  title?: string;
  link?: string;
  snippet?: string;
  date?: string;
  iso_date?: string;
  thumbnail?: string;
  thumbnail_small?: string;
  source?:
    | string
    | {
        name?: string;
        authors?: string[];
      };
  stories?: SerpApiNewsItem[];
}

interface SerpApiGoogleNewsResponse {
  error?: string;
  news_results?: SerpApiNewsItem[];
}

function parseSerpDate(item: SerpApiNewsItem): string {
  const raw = item.iso_date || item.date || "";
  if (raw) {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return new Date().toISOString();
}

export class SerpApiGoogleNewsAdapter implements NewsProviderAdapter {
  readonly slug = "serpapi";
  readonly name = "SerpApi (Google News)";

  async fetchHeadlines(params: ProviderFetchParams): Promise<ProviderFetchResult> {
    const base = (params.baseUrl || "https://serpapi.com").replace(/\/+$/, "");
    const endpoint = base.endsWith("/search.json") ? base : `${base}/search.json`;
    const qs = new URLSearchParams({
      engine: "google_news",
      api_key: params.apiKey,
      hl: params.language || "en",
    });
    if (params.country) qs.set("gl", params.country.toLowerCase());
    if (params.query) qs.set("q", params.query);
    else if (params.category) qs.set("q", params.category);

    const { data, rateLimitRemaining } = await fetchJsonWithRetry<SerpApiGoogleNewsResponse>(
      `${endpoint}?${qs.toString()}`,
      { timeoutMs: params.timeoutMs }
    );

    if (data.error) {
      throw new Error(`SerpApi error: ${data.error}`);
    }

    const rawList = Array.isArray(data.news_results) ? data.news_results : [];
    const flattened: SerpApiNewsItem[] = [];
    for (const item of rawList) {
      if (item.title && item.link) {
        flattened.push(item);
      }
      if (Array.isArray(item.stories)) {
        for (const sub of item.stories) {
          if (sub.title && sub.link) {
            flattened.push(sub);
          }
        }
      }
    }

    const maxItems = Math.min(params.maxArticles || 25, flattened.length);
    const articles: NormalizedArticle[] = flattened.slice(0, maxItems).map((item) => {
      const originalUrl = (item.link || "").trim();
      const title = (item.title || "").trim();
      const sourceName =
        typeof item.source === "string"
          ? item.source
          : item.source?.name || "Google News Source";
      const author =
        typeof item.source === "object" && Array.isArray(item.source?.authors)
          ? item.source.authors.filter(Boolean).join(", ")
          : "";

      let domain = "";
      try {
        domain = new URL(originalUrl).hostname.replace(/^www\./, "");
      } catch {
        domain = "";
      }

      return {
        providerArticleId: originalUrl,
        title,
        summary: (item.snippet || title).trim(),
        content: "",
        contentLicense: "summary_only",
        allowFullText: false,
        originalUrl,
        imageUrl: (item.thumbnail || item.thumbnail_small || "").trim(),
        imageCredit: sourceName,
        imageAlt: title,
        sourceName: sourceName.trim(),
        sourceDomain: domain,
        author: author.trim(),
        categoryHint: params.category || "",
        countryHint: (params.country || "").toUpperCase(),
        language: params.language || "en",
        publishedAt: parseSerpDate(item),
        isBreakingHint: false,
      };
    });

    return { articles, rateLimitRemaining, rawCount: rawList.length };
  }
}
