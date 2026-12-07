import type { NewsProviderAdapter } from "../types";
import { CustomJsonAdapter } from "./custom";
import { FreeNewsApiAdapter } from "./freenewsapi";
import { GNewsAdapter } from "./gnews";
import { MediaStackAdapter } from "./mediastack";
import { NewsApiOrgAdapter } from "./newsapi";
import { NewsDataAdapter } from "./newsdata";
import { SerpApiGoogleNewsAdapter } from "./serpapi";

const ADAPTERS: Record<string, NewsProviderAdapter> = {
  freenewsapi: new FreeNewsApiAdapter(),
  serpapi: new SerpApiGoogleNewsAdapter(),
  gnews: new GNewsAdapter(),
  newsdata: new NewsDataAdapter(),
  newsapi: new NewsApiOrgAdapter(),
  mediastack: new MediaStackAdapter(),
  custom: new CustomJsonAdapter(),
};

export function getProviderAdapter(slug: string): NewsProviderAdapter {
  const normalized = slug.trim().toLowerCase();
  return ADAPTERS[normalized] ?? ADAPTERS.custom;
}

export function listAvailableAdapters(): Array<{ slug: string; name: string }> {
  return Object.values(ADAPTERS).map((a) => ({ slug: a.slug, name: a.name }));
}
