"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { History, Search, X } from "lucide-react";
import type { ArticleRecord, CategoryRecord } from "@/lib/articles/queries";

function HighlightText({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q || q.length < 2) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={idx}
            className="rounded px-0.5 font-semibold"
            style={{
              backgroundColor: "color-mix(in srgb, var(--accent-primary) 22%, transparent)",
              color: "var(--text-primary)",
            }}
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

export function SearchClient({
  initialArticles,
  initialTotal,
  initialPage,
  initialTotalPages,
  categories,
  facets,
}: {
  initialArticles: ArticleRecord[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  categories: CategoryRecord[];
  facets: { countries: string[]; sources: string[] };
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentQ = searchParams.get("q") || "";

  const [input, setInput] = useState(currentQ);
  const [suggestions, setSuggestions] = useState<
    Array<{ title: string; slug: string; primary_section: string }>
  >([]);
  const [recentTerms, setRecentTerms] = useState<string[]>([]);

  useEffect(() => {
    setInput(currentQ);
    if (currentQ.trim()) {
      try {
        const raw = localStorage.getItem("gurunews-recent-searches");
        const prev = raw ? (JSON.parse(raw) as string[]) : [];
        const updated = [
          currentQ.trim(),
          ...prev.filter((item) => item.toLowerCase() !== currentQ.trim().toLowerCase()),
        ].slice(0, 6);
        localStorage.setItem("gurunews-recent-searches", JSON.stringify(updated));
        setRecentTerms(updated);
      } catch {
        // ignore storage errors
      }
    } else {
      try {
        const raw = localStorage.getItem("gurunews-recent-searches");
        if (raw) setRecentTerms(JSON.parse(raw) as string[]);
      } catch {
        // ignore
      }
    }
  }, [currentQ]);

  useEffect(() => {
    const trimmed = input.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search/suggest?q=${encodeURIComponent(trimmed)}`
        );
        if (res.ok) {
          const data = (await res.json()) as {
            suggestions: Array<{ title: string; slug: string; primary_section: string }>;
          };
          setSuggestions(data.suggestions);
        }
      } catch {
        // ignore suggestion fetch errors
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [input]);

  const applyParam = (key: string, val: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (val) next.set(key, val);
    else next.delete(key);
    next.delete("page");
    router.push(`/search?${next.toString()}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuggestions([]);
    applyParam("q", input.trim());
  };

  return (
    <div className="space-y-6">
      {/* Search Box + Suggestions */}
      <div className="relative">
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="search"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search headlines, topics, publishers, countries..."
              aria-label="Search GuruNEWS"
              className="w-full rounded-xl border py-3 pl-10 pr-10 text-base focus:outline-none focus:ring-2"
              style={{
                borderColor: "var(--border-color)",
                backgroundColor: "var(--bg-elevated)",
                color: "var(--text-primary)",
              }}
            />
            {input && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setInput("");
                  setSuggestions([]);
                  router.push("/search");
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2"
                style={{ color: "var(--text-muted)" }}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="rounded-xl px-6 py-3 text-sm font-semibold"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-contrast)",
            }}
          >
            Search
          </button>
        </form>

        {suggestions.length > 0 && (
          <div
            className="mt-2 rounded-xl border p-2 shadow-lg"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-elevated)",
            }}
          >
            <p className="px-2 py-1 text-xs font-semibold uppercase" style={{ color: "var(--text-muted)" }}>
              Instant Suggestions
            </p>
            {suggestions.map((s) => (
              <Link
                key={s.slug}
                href={`/news/${s.slug}`}
                className="block rounded-lg px-3 py-2 text-sm hover:opacity-80"
              >
                <span className="font-medium">{s.title}</span>{" "}
                <span className="text-xs uppercase" style={{ color: "var(--accent-primary)" }}>
                  ({s.primary_section})
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Recent Searches */}
      {recentTerms.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-medium" style={{ color: "var(--text-muted)" }}>
            <History className="h-3.5 w-3.5" /> Recent:
          </span>
          {recentTerms.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => applyParam("q", term)}
              className="rounded-full border px-3 py-1 hover:opacity-80"
              style={{
                borderColor: "var(--border-color)",
                backgroundColor: "var(--bg-surface)",
              }}
            >
              {term}
            </button>
          ))}
        </div>
      )}

      {/* Facet Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <select
          aria-label="Filter by section"
          value={searchParams.get("section") || ""}
          onChange={(e) => applyParam("section", e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--border-color)",
            backgroundColor: "var(--bg-surface)",
            color: "var(--text-primary)",
          }}
        >
          <option value="">National & International</option>
          <option value="national">National (India)</option>
          <option value="international">International</option>
        </select>

        <select
          aria-label="Filter by category"
          value={searchParams.get("category") || ""}
          onChange={(e) => applyParam("category", e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--border-color)",
            backgroundColor: "var(--bg-surface)",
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

        <select
          aria-label="Filter by country"
          value={searchParams.get("country") || ""}
          onChange={(e) => applyParam("country", e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--border-color)",
            backgroundColor: "var(--bg-surface)",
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

        <select
          aria-label="Filter by publisher"
          value={searchParams.get("source") || ""}
          onChange={(e) => applyParam("source", e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--border-color)",
            backgroundColor: "var(--bg-surface)",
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

        <input
          type="date"
          aria-label="Published from date"
          value={searchParams.get("dateFrom") || ""}
          onChange={(e) => applyParam("dateFrom", e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
          style={{
            borderColor: "var(--border-color)",
            backgroundColor: "var(--bg-surface)",
            color: "var(--text-primary)",
          }}
        />
      </div>

      {/* Results */}
      <div className="text-sm" style={{ color: "var(--text-muted)" }}>
        {initialTotal} {initialTotal === 1 ? "result" : "results"} found
        {currentQ ? ` for "${currentQ}"` : ""}
      </div>

      {initialArticles.length === 0 ? (
        <div
          className="rounded-xl border p-10 text-center"
          style={{
            borderColor: "var(--border-color)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          <h2 className="font-editorial text-xl font-bold">No matching articles</h2>
          <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
            Try adjusting your search keywords, section, or date filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {initialArticles.map((article) => (
            <article
              key={article.id}
              className="rounded-xl border p-5"
              style={{
                borderColor: "var(--border-color)",
                backgroundColor: "var(--bg-elevated)",
              }}
            >
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span
                  className="rounded px-2 py-0.5 uppercase"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    color: "var(--accent-primary)",
                  }}
                >
                  {article.primary_section === "national" ? "National" : "International"}
                </span>
                {article.category_name && (
                  <span style={{ color: "var(--text-muted)" }}>
                    {article.category_name}
                  </span>
                )}
                <span style={{ color: "var(--text-muted)" }}>
                  • {article.source_name}
                </span>
                <time dateTime={article.published_at} style={{ color: "var(--text-muted)" }}>
                  • {new Date(article.published_at).toLocaleDateString("en-IN")}
                </time>
              </div>
              <h2 className="mt-2 font-editorial text-xl font-bold hover:underline">
                <Link href={`/news/${article.slug}`}>
                  <HighlightText text={article.title} query={currentQ} />
                </Link>
              </h2>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                <HighlightText text={article.summary} query={currentQ} />
              </p>
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {initialTotalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          {initialPage > 1 && (
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams.toString());
                next.set("page", String(initialPage - 1));
                router.push(`/search?${next.toString()}`);
              }}
              className="rounded-lg border px-4 py-2 text-sm font-medium"
              style={{ borderColor: "var(--border-color)" }}
            >
              Previous
            </button>
          )}
          <span className="text-sm" style={{ color: "var(--text-muted)" }}>
            Page {initialPage} of {initialTotalPages}
          </span>
          {initialPage < initialTotalPages && (
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams.toString());
                next.set("page", String(initialPage + 1));
                router.push(`/search?${next.toString()}`);
              }}
              className="rounded-lg border px-4 py-2 text-sm font-medium"
              style={{ borderColor: "var(--border-color)" }}
            >
              Next
            </button>
          )}
        </div>
      )}
    </div>
  );
}
