import React, { Suspense } from "react";
import type { Metadata } from "next";
import {
  getActiveCategories,
  getFilterFacets,
  listPublishedArticles,
} from "@/lib/articles/queries";
import { NewsListingClient } from "@/components/NewsListingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Trending News",
  description: "Most-read and timely National and International stories on GuruNEWS.",
  alternates: { canonical: "/trending" },
};

export default async function TrendingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const page = Number.parseInt(sp.page || "1", 10) || 1;
  const data = listPublishedArticles({
    categorySlug: sp.category || undefined,
    country: sp.country || undefined,
    query: sp.q || undefined,
    sort: "trending",
    page,
    limit: 12,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-8 border-b pb-6" style={{ borderColor: "var(--border-color)" }}>
        <h1 className="font-editorial text-3xl font-bold sm:text-4xl">Trending Stories</h1>
        <p className="mt-2 text-base" style={{ color: "var(--text-secondary)" }}>
          Ranked using real reader views combined with 24-hour recency.
        </p>
      </header>
      <Suspense fallback={null}>
        <NewsListingClient
          initialArticles={data.articles}
          initialTotal={data.total}
          initialPage={data.page}
          initialTotalPages={data.totalPages}
          basePath="/trending"
          categories={getActiveCategories()}
          facets={getFilterFacets()}
        />
      </Suspense>
    </div>
  );
}
