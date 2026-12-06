import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ExternalLink, AlertCircle } from "lucide-react";
import {
  getPublishedArticleBySlug,
  getRelatedArticles,
} from "@/lib/articles/queries";
import { getSiteUrl, SITE_NAME } from "@/lib/config";
import { NewsCard } from "@/components/NewsCard";
import { ShareButtons } from "@/components/ShareButtons";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { article } = getPublishedArticleBySlug(slug);
  if (!article) {
    return { title: "Article Not Found", robots: { index: false, follow: false } };
  }

  const siteUrl = getSiteUrl();
  const canonical = article.canonical_url || `${siteUrl}/news/${article.slug}`;
  const title = article.seo_title || article.title;
  const description = article.seo_description || article.summary;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      type: "article",
      url: canonical,
      title,
      description,
      siteName: SITE_NAME,
      publishedTime: article.published_at,
      modifiedTime: article.modified_at,
      images: article.image_url ? [{ url: article.image_url, alt: article.image_alt || article.title }] : undefined,
    },
    twitter: {
      card: article.image_url ? "summary_large_image" : "summary",
      title,
      description,
      images: article.image_url ? [article.image_url] : undefined,
    },
    robots: {
      index: article.is_indexable === 1,
      follow: true,
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { article, redirectSlug } = getPublishedArticleBySlug(slug);

  if (redirectSlug) {
    permanentRedirect(`/news/${redirectSlug}`);
  }
  if (!article) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const canonical = article.canonical_url || `${siteUrl}/news/${article.slug}`;
  const sectionLabel =
    article.primary_section === "national" ? "National" : "International";
  const related = getRelatedArticles(article, 6);

  const newsArticleLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.summary,
    datePublished: article.published_at,
    dateModified: article.modified_at || article.published_at,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonical,
    },
    image: article.image_url ? [article.image_url] : undefined,
    author: article.author
      ? { "@type": "Person", name: article.author }
      : { "@type": "Organization", name: article.source_name },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: siteUrl,
    },
  };

  const breadcrumbItems = [
    { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
    {
      "@type": "ListItem",
      position: 2,
      name: sectionLabel,
      item: `${siteUrl}/${article.primary_section}`,
    },
  ];
  if (article.category_name && article.category_slug) {
    breadcrumbItems.push({
      "@type": "ListItem",
      position: 3,
      name: article.category_name,
      item: `${siteUrl}/category/${article.category_slug}`,
    });
  }
  breadcrumbItems.push({
    "@type": "ListItem",
    position: breadcrumbItems.length + 1,
    name: article.title,
    item: canonical,
  });

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbItems,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(newsArticleLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-xs" style={{ color: "var(--text-muted)" }}>
        <Link href="/" className="hover:underline">Home</Link>
        <span>→</span>
        <Link href={`/${article.primary_section}`} className="hover:underline">
          {sectionLabel}
        </Link>
        {article.category_name && article.category_slug && (
          <>
            <span>→</span>
            <Link href={`/category/${article.category_slug}`} className="hover:underline">
              {article.category_name}
            </Link>
          </>
        )}
        <span>→</span>
        <span className="truncate max-w-[260px]" style={{ color: "var(--text-primary)" }}>
          {article.title}
        </span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Main Article Column */}
        <article className="lg:col-span-8">
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
              <Link
                href={`/${article.primary_section}`}
                className="rounded px-2.5 py-1"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-contrast)",
                }}
              >
                {sectionLabel}
              </Link>
              {article.category_name && article.category_slug && (
                <Link
                  href={`/category/${article.category_slug}`}
                  className="rounded border px-2.5 py-1"
                  style={{ borderColor: "var(--border-color)" }}
                >
                  {article.category_name}
                </Link>
              )}
              {article.country && (
                <span style={{ color: "var(--text-muted)" }}>• {article.country}</span>
              )}
            </div>

            <h1 className="font-editorial text-3xl font-bold leading-tight sm:text-4xl lg:text-[2.6rem]">
              {article.title}
            </h1>

            <p className="text-lg leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {article.summary}
            </p>

            <div
              className="flex flex-wrap items-center justify-between gap-4 border-y py-4 text-xs sm:text-sm"
              style={{ borderColor: "var(--border-color)" }}
            >
              <div className="space-y-1">
                <p className="font-semibold">
                  Originally reported by{" "}
                  <span style={{ color: "var(--accent-primary)" }}>
                    {article.source_name}
                  </span>
                  {article.author ? ` • By ${article.author}` : ""}
                </p>
                <p style={{ color: "var(--text-muted)" }}>
                  Published:{" "}
                  <time dateTime={article.published_at}>
                    {new Date(article.published_at).toLocaleString("en-IN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </time>
                  {article.modified_at && article.modified_at !== article.published_at && (
                    <>
                      {" · "}Updated:{" "}
                      <time dateTime={article.modified_at}>
                        {new Date(article.modified_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                    </>
                  )}
                </p>
              </div>

              <ShareButtons
                articleId={article.id}
                section={article.primary_section}
                categorySlug={article.category_slug || ""}
                title={article.title}
                url={canonical}
              />
            </div>
          </header>

          {article.image_url && (
            <figure className="my-6 overflow-hidden rounded-xl border" style={{ borderColor: "var(--border-color)" }}>
              <img
                src={article.image_url}
                alt={article.image_alt || article.title}
                className="max-h-[480px] w-full object-cover"
              />
              {article.image_credit && (
                <figcaption
                  className="px-4 py-2 text-xs"
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    color: "var(--text-muted)",
                  }}
                >
                  Image credit: {article.image_credit}
                </figcaption>
              )}
            </figure>
          )}

          {article.correction_note && (
            <div
              className="my-6 flex items-start gap-3 rounded-xl border p-4 text-sm"
              style={{
                borderColor: "var(--accent-secondary)",
                backgroundColor: "var(--bg-surface)",
              }}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--accent-secondary)" }} />
              <div>
                <p className="font-bold">Editorial Correction Notice</p>
                <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
                  {article.correction_note}
                </p>
              </div>
            </div>
          )}

          {/* Article Body (Copyright & Licensing Compliant) */}
          <div className="prose-editorial max-w-[70ch] space-y-5 text-base leading-8 sm:text-lg">
            {article.allow_full_text === 1 && article.content ? (
              article.content.split(/\n+/).map((para, idx) => (
                <p key={idx}>{para}</p>
              ))
            ) : (
              <p>{article.summary}</p>
            )}
          </div>

          {/* Publisher Attribution & Original Story Link */}
          <div
            className="mt-8 rounded-xl border p-5"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            <p className="text-sm font-semibold">
              Source Attribution: Originally reported by {article.source_name}.
            </p>
            <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
              GuruNEWS respects publisher copyright and licensing terms. Read the complete
              report on the original publisher&apos;s website.
            </p>
            <a
              href={article.original_url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-contrast)",
              }}
            >
              Read Full Original Report at {article.source_name}
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </article>

        {/* Related Stories Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <div
            className="rounded-xl border p-5"
            style={{
              borderColor: "var(--border-color)",
              backgroundColor: "var(--bg-surface)",
            }}
          >
            <h2 className="mb-3 font-editorial text-xl font-bold">
              Related {sectionLabel} Stories
            </h2>
            {related.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                More stories will appear here as new articles are published.
              </p>
            ) : (
              <div>
                {related.map((item) => (
                  <NewsCard key={item.id} article={item} variant="compact" />
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
