import { fetchJsonWithRetry } from "../http";
import type {
  NewsProviderAdapter,
  NormalizedArticle,
  ProviderFetchParams,
  ProviderFetchResult,
} from "../types";

interface MediaStackResponse {
  data?: Array<{
    author?: string | null;
    title?: string;
    description?: string;
    url?: string;
    source?: string;
    image?: string | null;
    category?: string;
    language?: string;
    country?: string;
    published_at?: string;
  }>;
}

export class MediaStackAdapter implements NewsProviderAdapter {
  readonly slug = "mediastack";
  readonly name = "MediaStack";

  async fetchHeadlines(params: ProviderFetchParams): Promise<ProviderFetchResult> {
    const base = (params.baseUrl || "http://api.mediastack.com/v1").replace(/\/+$/, "");
    const qs = new URLSearchParams({
      access_key: params.apiKey,
      languages: params.language || "en",
      limit: String(Math.min(params.maxArticles || 25, 100)),
    });
    if (params.country) qs.set("countries", params.country.toLowerCase());
    if (params.category) qs.set("categories", params.category);
    if (params.query) qs.set("keywords", params.query);

    const { data, rateLimitRemaining } = await fetchJsonWithRetry<MediaStackResponse>(
      `${base}/news?${qs.toString()}`,
      { timeoutMs: params.timeoutMs }
    );

    const rawList = Array.isArray(data.data) ? data.data : [];
    const articles: NormalizedArticle[] = rawList
      .filter((item) => item.title && item.url)
      .map((item) => {
        let domain = "";
        try {
          domain = new URL(item.url || "").hostname.replace(/^www\./, "");
        } catch {
          domain = "";
        }
        return {
          providerArticleId: item.url || "",
          title: (item.title || "").trim(),
          summary: (item.description || "").trim(),
          content: "",
          contentLicense: "summary_only",
          allowFullText: false,
          originalUrl: (item.url || "").trim(),
          imageUrl: (item.image || "").trim(),
          imageCredit: item.source || "",
          imageAlt: (item.title || "").trim(),
          sourceName: (item.source || domain || "Unknown Source").trim(),
          sourceDomain: domain,
          author: (item.author || "").trim(),
          categoryHint: item.category || params.category || "",
          countryHint: (item.country || params.country || "").toUpperCase(),
          language: item.language || params.language || "en",
          publishedAt: item.published_at || new Date().toISOString(),
          isBreakingHint: false,
        };
      });

    return { articles, rateLimitRemaining, rawCount: rawList.length };
  }
}
