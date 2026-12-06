import { fetchJsonWithRetry } from "../http";
import type {
  NewsProviderAdapter,
  NormalizedArticle,
  ProviderFetchParams,
  ProviderFetchResult,
} from "../types";

interface NewsApiOrgResponse {
  status?: string;
  articles?: Array<{
    source?: { id?: string | null; name?: string };
    author?: string | null;
    title?: string;
    description?: string | null;
    url?: string;
    urlToImage?: string | null;
    publishedAt?: string;
    content?: string | null;
  }>;
}

export class NewsApiOrgAdapter implements NewsProviderAdapter {
  readonly slug = "newsapi";
  readonly name = "NewsAPI.org";

  async fetchHeadlines(params: ProviderFetchParams): Promise<ProviderFetchResult> {
    const base = (params.baseUrl || "https://newsapi.org/v2").replace(/\/+$/, "");
    const endpoint = params.query ? "everything" : "top-headlines";
    const qs = new URLSearchParams({
      pageSize: String(Math.min(params.maxArticles || 25, 100)),
      language: params.language || "en",
    });
    if (!params.query && params.country) qs.set("country", params.country.toLowerCase());
    if (!params.query && params.category) qs.set("category", params.category);
    if (params.query) qs.set("q", params.query);

    const { data, rateLimitRemaining } = await fetchJsonWithRetry<NewsApiOrgResponse>(
      `${base}/${endpoint}?${qs.toString()}`,
      {
        headers: { "X-Api-Key": params.apiKey },
        timeoutMs: params.timeoutMs,
      }
    );

    const rawList = Array.isArray(data.articles) ? data.articles : [];
    const articles: NormalizedArticle[] = rawList
      .filter((item) => item.title && item.url && item.title !== "[Removed]")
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
          imageUrl: (item.urlToImage || "").trim(),
          imageCredit: item.source?.name || "",
          imageAlt: (item.title || "").trim(),
          sourceName: (item.source?.name || domain || "Unknown Source").trim(),
          sourceDomain: domain,
          author: (item.author || "").trim(),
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
