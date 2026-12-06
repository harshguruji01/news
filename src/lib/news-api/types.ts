export type PrimarySection = "national" | "international";

export interface NormalizedArticle {
  providerArticleId: string;
  title: string;
  summary: string;
  content: string;
  contentLicense: "summary_only" | "licensed_full_text" | "public_domain";
  allowFullText: boolean;
  originalUrl: string;
  imageUrl: string;
  imageCredit: string;
  imageAlt: string;
  sourceName: string;
  sourceDomain: string;
  author: string;
  categoryHint: string;
  countryHint: string;
  language: string;
  publishedAt: string;
  isBreakingHint: boolean;
}

export interface ProviderFetchParams {
  apiKey: string;
  baseUrl: string;
  language?: string;
  country?: string;
  category?: string;
  query?: string;
  maxArticles?: number;
  timeoutMs?: number;
}

export interface ProviderFetchResult {
  articles: NormalizedArticle[];
  rateLimitRemaining?: number;
  rawCount: number;
}

export interface NewsProviderAdapter {
  readonly slug: string;
  readonly name: string;
  fetchHeadlines(params: ProviderFetchParams): Promise<ProviderFetchResult>;
}
