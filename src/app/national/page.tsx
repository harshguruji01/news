import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  getActiveCategories,
  getFilterFacets,
  listPublishedArticles,
} from "@/lib/articles/queries";
import { NewsListingClient } from "@/components/NewsListingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "National News — India",
  description:
    "Latest updates, government policy, economy, technology, education, and state news from across India on GuruNEWS.",
  alternates: { canonical: "/national" },
};

export default async function NationalPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const page = Number.parseInt(sp.page || "1", 10) || 1;
  const sort = sp.sort === "trending" ? "trending" : "latest";

  const data = listPublishedArticles({
    section: "national",
    categorySlug: sp.category || undefined,
    stateName: sp.state || undefined,
    sourceName: sp.source || undefined,
    query: sp.q || undefined,
    sort,
    page,
    limit: 12,
  });

  const categories = getActiveCategories().filter(
    (c) => c.primary_section === "national" || c.primary_section === "both"
  );
  const facets = getFilterFacets("national");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs" style={{ color: "var(--text-muted)" }}>
        <Link href="/" className="hover:underline">Home</Link>
        <span className="mx-2">/</span>
        <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
          National News
        </span>
      </nav>

      <header className="mb-8 border-b pb-6" style={{ borderColor: "var(--border-color)" }}>
        <h1 className="font-editorial text-3xl font-bold tracking-tight sm:text-4xl">
          NATIONAL NEWS
        </h1>
        <p className="mt-2 text-base" style={{ color: "var(--text-secondary)" }}>
          Latest updates, important developments and stories from across India.
        </p>
      </header>

      <Suspense fallback={null}>
        <NewsListingClient
          initialArticles={data.articles}
          initialTotal={data.total}
          initialPage={data.page}
          initialTotalPages={data.totalPages}
          basePath="/national"
          section="national"
          categories={categories}
          facets={facets}
        />
      </Suspense>
    </div>
  );
}
