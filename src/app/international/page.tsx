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
  title: "International News — World",
  description:
    "Stay informed about important global events, international politics, world economy, science, and environment on GuruNEWS.",
  alternates: { canonical: "/international" },
};

export default async function InternationalPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const page = Number.parseInt(sp.page || "1", 10) || 1;
  const sort = sp.sort === "trending" ? "trending" : "latest";

  const data = listPublishedArticles({
    section: "international",
    categorySlug: sp.category || undefined,
    country: sp.country || undefined,
    region: sp.region || undefined,
    sourceName: sp.source || undefined,
    query: sp.q || undefined,
    sort,
    page,
    limit: 12,
  });

  const categories = getActiveCategories();
  const facets = getFilterFacets("international");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs" style={{ color: "var(--text-muted)" }}>
        <Link href="/" className="hover:underline">Home</Link>
        <span className="mx-2">/</span>
        <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
          International News
        </span>
      </nav>

      <header className="mb-8 border-b pb-6" style={{ borderColor: "var(--border-color)" }}>
        <h1 className="font-editorial text-3xl font-bold tracking-tight sm:text-4xl">
          INTERNATIONAL NEWS
        </h1>
        <p className="mt-2 text-base" style={{ color: "var(--text-secondary)" }}>
          Stay informed about important events and developments around the world.
        </p>

        {facets.regions.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/international"
              className="rounded-full border px-3 py-1 text-xs font-medium"
              style={{ borderColor: "var(--border-color)" }}
            >
              All Regions
            </Link>
            {facets.regions.map((reg) => (
              <Link
                key={reg}
                href={`/international?region=${encodeURIComponent(reg)}`}
                className="rounded-full border px-3 py-1 text-xs font-medium hover:opacity-80"
                style={{
                  borderColor: "var(--border-color)",
                  backgroundColor:
                    sp.region === reg ? "var(--bg-surface)" : "transparent",
                }}
              >
                {reg}
              </Link>
            ))}
          </div>
        )}
      </header>

      <Suspense fallback={null}>
        <NewsListingClient
          initialArticles={data.articles}
          initialTotal={data.total}
          initialPage={data.page}
          initialTotalPages={data.totalPages}
          basePath="/international"
          section="international"
          categories={categories}
          facets={facets}
        />
      </Suspense>
    </div>
  );
}
