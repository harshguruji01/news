"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ArticleRecord, CategoryRecord } from "@/lib/articles/queries";
import { NewsCard } from "./NewsCard";

interface NewsListingClientProps {
  initialArticles: ArticleRecord[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  basePath: string;
  section?: "national" | "international";
  categories: CategoryRecord[];
  facets: {
    countries: string[];
    regions: string[];
    states: string[];
    sources: string[];
  };
  hideSectionFilter?: boolean;
}

export function NewsListingClient({
  initialArticles,
  initialTotal,
  initialPage,
  initialTotalPages,
  basePath,
  section,
  categories,
  facets,
}: NewsListingClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [articles, setArticles] = useState<ArticleRecord[]>(initialArticles);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [total, setTotal] = useState(initialTotal);
  const [loadingMore, setLoadingMore] = useState(false);
  const [localQuery, setLocalQuery] = useState(searchParams.get("q") || "");

  // Keep synced when server props change on navigation
  React.useEffect(() => {
    setArticles(initialArticles);
    setPage(initialPage);
    setTotalPages(initialTotalPages);
    setTotal(initialTotal);
  }, [initialArticles, initialPage, initialTotalPages, initialTotal]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilter("q", localQuery.trim());
  };

  const handleLoadMore = async () => {
    if (loadingMore || page >= totalPages) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const params = new URLSearchParams(searchParams.toString());
      if (section) params.set("section", section);
      params.set("page", String(nextPage));
      const res = await fetch(`/api/articles?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as {
          articles: ArticleRecord[];
          page: number;
          totalPages: number;
          total: number;
        };
        setArticles((prev) => [...prev, ...data.articles]);
        setPage(data.page);
        setTotalPages(data.totalPages);
        setTotal(data.total);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div
        className="rounded-xl border p-4"
        style={{
          borderColor: "var(--border-color)",
          backgroundColor: "var(--bg-surface)",
        }}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <form onSubmit={handleSearch} className="flex gap-2 sm:col-span-2 lg:col-span-2">
            <input
              type="search"
              value={localQuery}
              onChange={(e) => setLocalQuery(e.target.value)}
              placeholder="Filter headlines or keywords..."
              aria-label="Filter articles"
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{
                borderColor: "var(--border-color)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
              }}
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg px-3.5 py-2 text-sm font-semibold"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-contrast)",
              }}
            >
              Apply
            </button>
          </form>

          <select
            aria-label="Filter by category"
            value={searchParams.get("category") || ""}
            onChange={(e) => updateFilter("category", e.target.value)}
            className="rounded-lg border px-3 py-2 text-sm"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-primary)",
              color: "var(--text-primary)",
            }}
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>

          {section === "national" && facets.states.length > 0 ? (
            <select
              aria-label="Filter by Indian state"
              value={searchParams.get("state") || ""}
              onChange={(e) => updateFilter("state", e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
              style={{
                borderColor: "var(--border-color)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
              }}
            >
              <option value="">All States / Regions</option>
              {facets.states.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          ) : facets.countries.length > 0 ? (
            <select
              aria-label="Filter by country"
              value={searchParams.get("country") || ""}
              onChange={(e) => updateFilter("country", e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
              style={{
                borderColor: "var(--border-color)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
              }}
            >
              <option value="">All Countries</option>
              {facets.countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : (
            <select
              aria-label="Filter by source"
              value={searchParams.get("source") || ""}
              onChange={(e) => updateFilter("source", e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
              style={{
                borderColor: "var(--border-color)",
                backgroundColor: "var(--bg-primary)",
                color: "var(--text-primary)",
              }}
            >
              <option value="">All Publishers</option>
              {facets.sources.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Sort stories"
            value={searchParams.get("sort") || "latest"}
            onChange={(e) => updateFilter("sort", e.target.value)}
            className="rounded-lg border px-3 py-2 text-sm"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-primary)",
              color: "var(--text-primary)",
            }}
          >
            <option value="latest">Sort: Latest First</option>
            <option value="trending">Sort: Trending</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
          <span>
            Showing {articles.length} of {total} published stories
          </span>
          {searchParams.toString() && (
            <button
              type="button"
              onClick={() => {
                setLocalQuery("");
                router.push(basePath);
              }}
              className="font-semibold hover:underline"
              style={{ color: "var(--accent-primary)" }}
            >
              Clear all filters
            </button>
          )}
        </div>
      </div>

      {/* Articles Grid */}
      {articles.length === 0 ? (
        <div
          className="rounded-xl border p-10 text-center"
          style={{
            borderColor: "var(--border-color)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          <h2 className="font-editorial text-xl font-bold">
            No published stories match your current view
          </h2>
          <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
            Stories appear automatically once your News API provider syncs or editors approve new articles.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <NewsCard key={article.id} article={article} variant="standard" />
          ))}
        </div>
      )}

      {/* Load More & Pagination */}
      {page < totalPages && (
        <div className="flex justify-center pt-4">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="rounded-lg border px-6 py-2.5 text-sm font-semibold transition-opacity hover:opacity-85 disabled:opacity-50"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-primary)",
            }}
          >
            {loadingMore ? "Loading more stories..." : `Load More (${total - articles.length} remaining)`}
          </button>
        </div>
      )}
    </div>
  );
}
