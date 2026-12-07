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
  incipit?: string;
  url?: string;
  original_url?: string;
  link?: string;
  image_url?: string;
  thumbnail?: string;
  image?: string;
  source?: string | { name?: string; domain?: string };
  publisher?: string;
  author?: string;
  authors?: string[];
  category?: string;
  categories?: string[];
  topics?: string[];
  country?: string;
  countries?: string[];
  language?: string;
  languages?: string[];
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

      const originalUrl = (detail.original_url || detail.url || detail.link || "").trim();
      const title = (detail.title || "").trim();
      if (!title || !originalUrl) continue;

      const sourceName =
        detail.publisher ||
        (typeof detail.source === "string"
          ? detail.source
          : detail.source?.name) ||
        "External Publisher";

      let domain = typeof detail.source === "object" ? detail.source?.domain || "" : "";
      if (!domain) {
        try {
          domain = new URL(originalUrl).hostname.replace(/^www\./, "");
        } catch {
          domain = "";
        }
      }

      const author =
        detail.author ||
        (Array.isArray(detail.authors) ? detail.authors.filter(Boolean).join(", ") : "");
      const categoryHint =
        detail.category ||
        (Array.isArray(detail.topics) && detail.topics[0]) ||
        (Array.isArray(detail.categories) && detail.categories[0]) ||
        params.category ||
        "";
      const countryHint =
        detail.country ||
        (Array.isArray(detail.countries) && detail.countries[0]) ||
        params.country ||
        "";
      const language =
        detail.language ||
        (Array.isArray(detail.languages) && detail.languages[0]) ||
        params.language ||
        "en";

      articles.push({
        providerArticleId: detail.uuid || originalUrl,
        title,
        summary: (detail.incipit || detail.description || detail.summary || title).trim(),
        content: "",
        contentLicense: "summary_only",
        allowFullText: false,
        originalUrl,
        imageUrl: (detail.thumbnail || detail.image_url || detail.image || "").trim(),
        imageCredit: sourceName,
        imageAlt: title,
        sourceName: sourceName.trim(),
        sourceDomain: domain,
        author: author.trim(),
        categoryHint,
        countryHint: countryHint.toUpperCase(),
        language,
        publishedAt: detail.published_at || new Date().toISOString(),
        isBreakingHint: false,
      });
    }

    return { articles, rateLimitRemaining, rawCount: rawList.length };
  }
}
