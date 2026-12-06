import React, { Suspense } from "react";
import type { Metadata } from "next";
import {
  getActiveCategories,
  getFilterFacets,
  listPublishedArticles,
} from "@/lib/articles/queries";
import type { PrimarySection } from "@/lib/news-api/types";
import { SearchClient } from "@/components/SearchClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Search News",
  description: "Search National and International news stories across GuruNEWS.",
  robots: {
    index: false,
    follow: true,
  },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const section: PrimarySection | undefined =
    sp.section === "national" || sp.section === "international"
      ? sp.section
      : undefined;
  const page = Number.parseInt(sp.page || "1", 10) || 1;

  const data = listPublishedArticles({
    section,
    categorySlug: sp.category || undefined,
    country: sp.country || undefined,
    sourceName: sp.source || undefined,
    dateFrom: sp.dateFrom || undefined,
    query: sp.q || undefined,
    page,
    limit: 15,
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="font-editorial text-3xl font-bold sm:text-4xl">
          Search GuruNEWS
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          Search indexed headlines, summaries, publishers, countries, and categories.
        </p>
      </header>

      <Suspense fallback={null}>
        <SearchClient
          initialArticles={data.articles}
          initialTotal={data.total}
          initialPage={data.page}
          initialTotalPages={data.totalPages}
          categories={getActiveCategories()}
          facets={getFilterFacets()}
        />
      </Suspense>
    </div>
  );
}
