import React, { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getActiveCategories,
  getCategoryBySlug,
  getFilterFacets,
  listPublishedArticles,
} from "@/lib/articles/queries";
import type { PrimarySection } from "@/lib/news-api/types";
import { NewsListingClient } from "@/components/NewsListingClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = getCategoryBySlug(slug);
  if (!cat) {
    return { title: "Category Not Found" };
  }
  return {
    title: `${cat.name} News`,
    description: cat.description || `Latest ${cat.name} news from India and around the world on GuruNEWS.`,
    alternates: { canonical: `/category/${cat.slug}` },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const cat = getCategoryBySlug(slug);
  if (!cat) {
    notFound();
  }

  const section: PrimarySection | undefined =
    sp.section === "national" || sp.section === "international"
      ? sp.section
      : undefined;
  const page = Number.parseInt(sp.page || "1", 10) || 1;

  const data = listPublishedArticles({
    section,
    categorySlug: cat.slug,
    query: sp.q || undefined,
    sort: sp.sort === "trending" ? "trending" : "latest",
    page,
    limit: 12,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-xs" style={{ color: "var(--text-muted)" }}>
        <Link href="/" className="hover:underline">Home</Link>
        <span className="mx-2">/</span>
        <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
          {cat.name}
        </span>
      </nav>

      <header className="mb-8 border-b pb-6" style={{ borderColor: "var(--border-color)" }}>
        <h1 className="font-editorial text-3xl font-bold sm:text-4xl">
          {cat.name} News
        </h1>
        {cat.description && (
          <p className="mt-2 text-base" style={{ color: "var(--text-secondary)" }}>
            {cat.description}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href={`/category/${cat.slug}`}
            className="rounded-full border px-3.5 py-1 text-xs font-semibold"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: !section ? "var(--accent-primary)" : "transparent",
              color: !section ? "var(--accent-contrast)" : "var(--text-primary)",
            }}
          >
            All ({cat.name})
          </Link>
          <Link
            href={`/category/${cat.slug}?section=national`}
            className="rounded-full border px-3.5 py-1 text-xs font-semibold"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: section === "national" ? "var(--accent-primary)" : "transparent",
              color: section === "national" ? "var(--accent-contrast)" : "var(--text-primary)",
            }}
          >
            National (India)
          </Link>
          <Link
            href={`/category/${cat.slug}?section=international`}
            className="rounded-full border px-3.5 py-1 text-xs font-semibold"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: section === "international" ? "var(--accent-primary)" : "transparent",
              color: section === "international" ? "var(--accent-contrast)" : "var(--text-primary)",
            }}
          >
            International
          </Link>
        </div>
      </header>

      <Suspense fallback={null}>
        <NewsListingClient
          initialArticles={data.articles}
          initialTotal={data.total}
          initialPage={data.page}
          initialTotalPages={data.totalPages}
          basePath={`/category/${cat.slug}`}
          section={section}
          categories={getActiveCategories()}
          facets={getFilterFacets(section)}
        />
      </Suspense>
    </div>
  );
}
