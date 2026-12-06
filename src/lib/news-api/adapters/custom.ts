import { fetchJsonWithRetry } from "../http";
import type {
  NewsProviderAdapter,
  NormalizedArticle,
  ProviderFetchParams,
  ProviderFetchResult,
} from "../types";

interface GenericArticleItem {
  id?: string;
  title?: string;
  headline?: string;
  summary?: string;
  description?: string;
  content?: string;
  url?: string;
  link?: string;
  image?: string;
  imageUrl?: string;
  source?: string | { name?: string };
  author?: string;
  category?: string;
  country?: string;
  language?: string;
  publishedAt?: string;
  published_at?: string;
  isBreaking?: boolean;
  allowFullText?: boolean;
}

export class CustomJsonAdapter implements NewsProviderAdapter {
  readonly slug = "custom";
  readonly name = "Custom JSON / REST";

  async fetchHeadlines(params: ProviderFetchParams): Promise<ProviderFetchResult> {
    if (!params.baseUrl) {
      throw new Error("Custom provider requires a configured Base URL.");
    }
    const headers: Record<string, string> = {};
    if (params.apiKey) {
      headers["Authorization"] = `Bearer ${params.apiKey}`;
    }

    const { data, rateLimitRemaining } = await fetchJsonWithRetry<
      GenericArticleItem[] | { articles?: GenericArticleItem[]; data?: GenericArticleItem[] }
    >(params.baseUrl, { headers, timeoutMs: params.timeoutMs });

    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data.articles)
        ? data.articles
        : Array.isArray(data.data)
          ? data.data
          : [];

    const articles: NormalizedArticle[] = rawList
      .filter((item) => (item.title || item.headline) && (item.url || item.link))
      .map((item) => {
        const url = (item.url || item.link || "").trim();
        const title = (item.title || item.headline || "").trim();
        const sourceName =
          typeof item.source === "string"
            ? item.source
            : item.source?.name || "External Publisher";
        let domain = "";
        try {
          domain = new URL(url).hostname.replace(/^www\./, "");
        } catch {
          domain = "";
        }
        return {
          providerArticleId: item.id || url,
          title,
          summary: (item.summary || item.description || "").trim(),
          content: item.allowFullText ? (item.content || "").trim() : "",
          contentLicense: item.allowFullText ? "licensed_full_text" : "summary_only",
          allowFullText: Boolean(item.allowFullText),
          originalUrl: url,
          imageUrl: (item.image || item.imageUrl || "").trim(),
          imageCredit: sourceName,
          imageAlt: title,
          sourceName,
          sourceDomain: domain,
          author: (item.author || "").trim(),
          categoryHint: item.category || params.category || "",
          countryHint: (item.country || params.country || "").toUpperCase(),
          language: item.language || params.language || "en",
          publishedAt: item.publishedAt || item.published_at || new Date().toISOString(),
          isBreakingHint: Boolean(item.isBreaking),
        };
      });

    return { articles, rateLimitRemaining, rawCount: rawList.length };
  }
}
