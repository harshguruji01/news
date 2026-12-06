import { fetchJsonWithRetry } from "../http";
import type {
  NewsProviderAdapter,
  NormalizedArticle,
  ProviderFetchParams,
  ProviderFetchResult,
} from "../types";

interface GNewsResponse {
  totalArticles?: number;
  articles?: Array<{
    title?: string;
    description?: string;
    content?: string;
    url?: string;
    image?: string;
    publishedAt?: string;
    source?: {
      name?: string;
      url?: string;
    };
  }>;
}

export class GNewsAdapter implements NewsProviderAdapter {
  readonly slug = "gnews";
  readonly name = "GNews";

  async fetchHeadlines(params: ProviderFetchParams): Promise<ProviderFetchResult> {
    const base = (params.baseUrl || "https://gnews.io/api/v4").replace(/\/+$/, "");
    const endpoint = params.query ? "search" : "top-headlines";
    const qs = new URLSearchParams({
      apikey: params.apiKey,
      lang: params.language || "en",
      max: String(Math.min(params.maxArticles || 25, 100)),
    });
    if (params.country) qs.set("country", params.country.toLowerCase());
    if (params.category && !params.query) qs.set("category", params.category);
    if (params.query) qs.set("q", params.query);

    const { data, rateLimitRemaining } = await fetchJsonWithRetry<GNewsResponse>(
      `${base}/${endpoint}?${qs.toString()}`,
      { timeoutMs: params.timeoutMs }
    );

    const rawList = Array.isArray(data.articles) ? data.articles : [];
    const articles: NormalizedArticle[] = rawList
      .filter((item) => item.title && item.url)
      .map((item) => {
        const sourceUrl = item.source?.url || item.url || "";
        let domain = "";
        try {
          domain = new URL(sourceUrl).hostname.replace(/^www\./, "");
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
          imageCredit: item.source?.name || "",
          imageAlt: (item.title || "").trim(),
          sourceName: (item.source?.name || domain || "Unknown Source").trim(),
          sourceDomain: domain,
          author: "",
          categoryHint: params.category || "",
          countryHint: (params.country || "").toUpperCase(),
          language: params.language || "en",
          publishedAt: item.publishedAt || new Date().toISOString(),
          isBreakingHint: false,
        };
      });

    return { articles, rateLimitRemaining, rawCount: rawList.length };
  }
}
