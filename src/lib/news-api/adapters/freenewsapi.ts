import { fetchJsonWithRetry } from "../http";
import type {
  NewsProviderAdapter,
  NormalizedArticle,
  ProviderFetchParams,
  ProviderFetchResult,
} from "../types";

interface FreeNewsListItem {
  uuid?: string;
  title?: string;
  description?: string;
  summary?: string;
  url?: string;
  link?: string;
  image_url?: string;
  image?: string;
  source?: string | { name?: string; domain?: string };
  author?: string;
  category?: string;
  categories?: string[];
  country?: string;
  language?: string;
  published_at?: string;
}

interface FreeNewsListResponse {
  data?: FreeNewsListItem[];
}

interface FreeNewsDetailResponse {
  data?: FreeNewsListItem;
}

export class FreeNewsApiAdapter implements NewsProviderAdapter {
  readonly slug = "freenewsapi";
  readonly name = "FreeNewsApi.io";

  async fetchHeadlines(params: ProviderFetchParams): Promise<ProviderFetchResult> {
    const base = (params.baseUrl || "https://api.freenewsapi.io").replace(/\/+$/, "");
    const qs = new URLSearchParams({
      language: params.language || "en",
    });
    if (params.country) qs.set("country", params.country.toLowerCase());
    if (params.query) qs.set("in_title", params.query);
    if (params.category) qs.set("category", params.category);

    const headers = { "x-api-key": params.apiKey };
    const { data, rateLimitRemaining } = await fetchJsonWithRetry<FreeNewsListResponse>(
      `${base}/v1/news?${qs.toString()}`,
      { headers, timeoutMs: params.timeoutMs }
    );

    const rawList = Array.isArray(data.data) ? data.data : [];
    const maxItems = Math.min(params.maxArticles || 15, rawList.length);
    const articles: NormalizedArticle[] = [];

    for (const item of rawList.slice(0, maxItems)) {
      let detail: FreeNewsListItem = item;
      if (item.uuid && (!item.url || !item.description)) {
        try {
          const detailRes = await fetchJsonWithRetry<FreeNewsDetailResponse | FreeNewsListItem>(
            `${base}/v1/details?uuid=${encodeURIComponent(item.uuid)}`,
            { headers, timeoutMs: params.timeoutMs, maxRetries: 1 }
          );
          const resolved =
            "data" in detailRes.data && detailRes.data.data
              ? detailRes.data.data
              : (detailRes.data as FreeNewsListItem);
          detail = { ...item, ...resolved };
        } catch {
          // Fall back to list item fields if detail lookup fails
        }
      }

      const originalUrl = (detail.url || detail.link || "").trim();
      const title = (detail.title || "").trim();
      if (!title || !originalUrl) continue;

      const sourceName =
        typeof detail.source === "string"
          ? detail.source
          : detail.source?.name || "External Publisher";

      let domain = typeof detail.source === "object" ? detail.source?.domain || "" : "";
      if (!domain) {
        try {
          domain = new URL(originalUrl).hostname.replace(/^www\./, "");
        } catch {
          domain = "";
        }
      }

      articles.push({
        providerArticleId: detail.uuid || originalUrl,
        title,
        summary: (detail.description || detail.summary || title).trim(),
        content: "",
        contentLicense: "summary_only",
        allowFullText: false,
        originalUrl,
        imageUrl: (detail.image_url || detail.image || "").trim(),
        imageCredit: sourceName,
        imageAlt: title,
        sourceName: sourceName.trim(),
        sourceDomain: domain,
        author: (detail.author || "").trim(),
        categoryHint:
          detail.category ||
          (Array.isArray(detail.categories) && detail.categories[0]) ||
          params.category ||
          "",
        countryHint: (detail.country || params.country || "").toUpperCase(),
        language: detail.language || params.language || "en",
        publishedAt: detail.published_at || new Date().toISOString(),
        isBreakingHint: false,
      });
    }

    return { articles, rateLimitRemaining, rawCount: rawList.length };
  }
}
