import { fetchJsonWithRetry } from "../http";
import type {
  NewsProviderAdapter,
  NormalizedArticle,
  ProviderFetchParams,
  ProviderFetchResult,
} from "../types";

interface NewsDataResponse {
  status?: string;
  results?: Array<{
    article_id?: string;
    title?: string;
    link?: string;
    description?: string;
    content?: string;
    pubDate?: string;
    image_url?: string;
    source_id?: string;
    source_name?: string;
    source_url?: string;
    creator?: string[] | null;
    category?: string[];
    country?: string[];
    language?: string;
  }>;
}

export class NewsDataAdapter implements NewsProviderAdapter {
  readonly slug = "newsdata";
  readonly name = "NewsData.io";

  async fetchHeadlines(params: ProviderFetchParams): Promise<ProviderFetchResult> {
    const base = (params.baseUrl || "https://newsdata.io/api/1").replace(/\/+$/, "");
    const qs = new URLSearchParams({
      apikey: params.apiKey,
      language: params.language || "en",
    });
    if (params.country) qs.set("country", params.country.toLowerCase());
    if (params.category) qs.set("category", params.category);
    if (params.query) qs.set("q", params.query);

    const { data, rateLimitRemaining } = await fetchJsonWithRetry<NewsDataResponse>(
      `${base}/latest?${qs.toString()}`,
      { timeoutMs: params.timeoutMs }
    );

    const rawList = Array.isArray(data.results) ? data.results : [];
    const articles: NormalizedArticle[] = rawList
      .filter((item) => item.title && item.link)
      .map((item) => {
        let domain = "";
        try {
          domain = new URL(item.source_url || item.link || "").hostname.replace(/^www\./, "");
        } catch {
          domain = "";
        }
        return {
          providerArticleId: item.article_id || item.link || "",
          title: (item.title || "").trim(),
          summary: (item.description || "").trim(),
          content: "",
          contentLicense: "summary_only",
          allowFullText: false,
          originalUrl: (item.link || "").trim(),
          imageUrl: (item.image_url || "").trim(),
          imageCredit: item.source_name || item.source_id || "",
          imageAlt: (item.title || "").trim(),
          sourceName: (item.source_name || item.source_id || domain || "Unknown Source").trim(),
          sourceDomain: domain,
          author: Array.isArray(item.creator) ? item.creator.filter(Boolean).join(", ") : "",
          categoryHint: Array.isArray(item.category) && item.category[0] ? item.category[0] : params.category || "",
          countryHint: Array.isArray(item.country) && item.country[0] ? item.country[0].toUpperCase() : (params.country || "").toUpperCase(),
          language: item.language || params.language || "en",
          publishedAt: item.pubDate ? new Date(item.pubDate).toISOString() : new Date().toISOString(),
          isBreakingHint: false,
        };
      });

    return { articles, rateLimitRemaining, rawCount: rawList.length };
  }
}
