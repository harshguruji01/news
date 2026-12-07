import React from "react";
import Link from "next/link";
import { ArrowRight, Globe, Flag, TrendingUp, Clock, Sparkles } from "lucide-react";
import {
  getActiveCategories,
  getBreakingArticles,
  getFeaturedArticles,
  getLastSyncTimestamp,
  listPublishedArticles,
} from "@/lib/articles/queries";
import { BreakingTicker } from "@/components/BreakingTicker";
import { NewsCard } from "@/components/NewsCard";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const breaking = getBreakingArticles(10);
  const heroStories = getFeaturedArticles(4);
  const national = listPublishedArticles({ section: "national", limit: 6 }).articles;
  const international = listPublishedArticles({ section: "international", limit: 6 }).articles;
  const latest = listPublishedArticles({ sort: "latest", limit: 6 }).articles;
  const trending = listPublishedArticles({ sort: "trending", limit: 5 }).articles;
  const categories = getActiveCategories();
  const lastSync = getLastSyncTimestamp();

  const leadStory = heroStories[0] ?? null;
  const supportingStories = heroStories.slice(1, 4);

  const categorySections = categories.slice(0, 6).map((cat) => ({
    category: cat,
    articles: listPublishedArticles({ categorySlug: cat.slug, limit: 3 }).articles,
  }));

  return (
    <div>
      <BreakingTicker
        items={breaking.map((b) => ({ id: b.id, title: b.title, slug: b.slug }))}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Category Quick Strip */}
        <div
          className="mb-8 flex items-center gap-2 overflow-x-auto pb-2"
          aria-label="News categories"
        >
          <Link
            href="/national"
            className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-contrast)",
            }}
          >
            National (India)
          </Link>
          <Link
            href="/international"
            className="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wide"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            International
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              className="shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-opacity hover:opacity-80"
              style={{
                borderColor: "var(--border-color)",
                color: "var(--text-secondary)",
              }}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {/* Empty State if no API key / no articles yet */}
        {!leadStory ? (
          <section
            className="rounded-2xl border p-8 text-center sm:p-12"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            <Sparkles
              className="mx-auto h-10 w-10"
              style={{ color: "var(--accent-primary)" }}
            />
            <h1 className="mt-4 font-editorial text-3xl font-bold sm:text-4xl">
              Welcome to GuruNEWS
            </h1>
            <p
              className="mx-auto mt-3 max-w-2xl text-base leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Your World. Your News. Your Knowledge. Live National and International
              stories are being synchronized. Please check back shortly.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/national"
                className="rounded-lg px-5 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-contrast)",
                }}
              >
                National News
              </Link>
              <Link
                href="/international"
                className="rounded-lg border px-5 py-2.5 text-sm font-semibold"
                style={{ borderColor: "var(--border-color)" }}
              >
                International News
              </Link>
              <Link
                href="/about"
                className="rounded-lg border px-5 py-2.5 text-sm font-semibold"
                style={{ borderColor: "var(--border-color)" }}
              >
                About GuruNEWS
              </Link>
            </div>
          </section>
        ) : (
          <>
            {/* Hero Editorial Section */}
            <section aria-labelledby="hero-heading" className="mb-12">
              <div className="mb-4 flex items-center justify-between">
                <h1 id="hero-heading" className="font-editorial text-2xl font-bold sm:text-3xl">
                  Top Stories
                </h1>
                {lastSync && (
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    Last synced: {new Date(lastSync).toLocaleString("en-IN")}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <NewsCard article={leadStory} variant="featured" />
                </div>
                <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                  {supportingStories.map((story) => (
                    <NewsCard key={story.id} article={story} variant="horizontal" />
                  ))}
                </div>
              </div>
            </section>

            {/* Primary Sections: National & International */}
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="space-y-12 lg:col-span-8">
                {/* National News Section */}
                <section aria-labelledby="national-heading">
                  <div
                    className="mb-5 flex items-center justify-between border-b pb-3"
                    style={{ borderColor: "var(--border-color)" }}
                  >
                    <div className="flex items-center gap-2">
                      <Flag className="h-5 w-5" style={{ color: "var(--accent-primary)" }} />
                      <h2 id="national-heading" className="font-editorial text-2xl font-bold">
                        National News — India
                      </h2>
                    </div>
                    <Link
                      href="/national"
                      className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      View All <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>

                  {national.length === 0 ? (
                    <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                      No published National stories yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                      {national.map((article) => (
                        <NewsCard key={article.id} article={article} variant="standard" />
                      ))}
                    </div>
                  )}
                </section>

                {/* International News Section */}
                <section aria-labelledby="international-heading">
                  <div
                    className="mb-5 flex items-center justify-between border-b pb-3"
                    style={{ borderColor: "var(--border-color)" }}
                  >
                    <div className="flex items-center gap-2">
                      <Globe className="h-5 w-5" style={{ color: "var(--accent-primary)" }} />
                      <h2 id="international-heading" className="font-editorial text-2xl font-bold">
                        International News — World
                      </h2>
                    </div>
                    <Link
                      href="/international"
                      className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      View All <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>

                  {international.length === 0 ? (
                    <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                      No published International stories yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                      {international.map((article) => (
                        <NewsCard key={article.id} article={article} variant="standard" />
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Sidebar: Latest & Trending */}
              <aside className="space-y-8 lg:col-span-4">
                <section
                  aria-labelledby="trending-heading"
                  className="rounded-xl border p-5"
                  style={{
                    borderColor: "var(--border-color)",
                    backgroundColor: "var(--bg-surface)",
                  }}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4" style={{ color: "var(--accent-secondary)" }} />
                      <h2 id="trending-heading" className="font-editorial text-lg font-bold">
                        Trending Stories
                      </h2>
                    </div>
                    <Link
                      href="/trending"
                      className="text-xs font-semibold hover:underline"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      View All
                    </Link>
                  </div>
                  <div>
                    {trending.map((item) => (
                      <NewsCard key={item.id} article={item} variant="compact" />
                    ))}
                  </div>
                </section>

                <section
                  aria-labelledby="latest-heading"
                  className="rounded-xl border p-5"
                  style={{
                    borderColor: "var(--border-color)",
                    backgroundColor: "var(--bg-surface)",
                  }}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" style={{ color: "var(--accent-primary)" }} />
                      <h2 id="latest-heading" className="font-editorial text-lg font-bold">
                        Latest Updates
                      </h2>
                    </div>
                    <Link
                      href="/latest"
                      className="text-xs font-semibold hover:underline"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      View All
                    </Link>
                  </div>
                  <div>
                    {latest.map((item) => (
                      <NewsCard key={item.id} article={item} variant="compact" />
                    ))}
                  </div>
                </section>
              </aside>
            </div>

            {/* Secondary Editorial Category Sections */}
            <div className="mt-14 space-y-12">
              {categorySections
                .filter((cs) => cs.articles.length > 0)
                .map(({ category, articles }) => (
                  <section key={category.id} aria-labelledby={`cat-${category.slug}`}>
                    <div
                      className="mb-5 flex items-center justify-between border-b pb-3"
                      style={{ borderColor: "var(--border-color)" }}
                    >
                      <h2 id={`cat-${category.slug}`} className="font-editorial text-xl font-bold sm:text-2xl">
                        {category.name}
                      </h2>
                      <Link
                        href={`/category/${category.slug}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                        style={{ color: "var(--accent-primary)" }}
                      >
                        View All <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                      {articles.map((a) => (
                        <NewsCard key={a.id} article={a} variant="standard" />
                      ))}
                    </div>
                  </section>
                ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
