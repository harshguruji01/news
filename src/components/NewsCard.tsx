import React from "react";
import Link from "next/link";
import type { ArticleRecord } from "@/lib/articles/queries";

export type NewsCardVariant = "featured" | "standard" | "compact" | "horizontal";

function formatRelativeOrDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function NewsCard({
  article,
  variant = "standard",
}: {
  article: ArticleRecord;
  variant?: NewsCardVariant;
}) {
  const sectionLabel =
    article.primary_section === "national" ? "National" : "International";

  if (variant === "compact") {
    return (
      <article
        className="group border-b py-3.5 last:border-b-0"
        style={{ borderColor: "var(--border-color)" }}
      >
        <div className="flex items-center gap-2 text-xs font-medium" style={{ color: "var(--text-muted)" }}>
          <span className="uppercase tracking-wide" style={{ color: "var(--accent-primary)" }}>
            {article.category_name || sectionLabel}
          </span>
          <span>•</span>
          <span>{article.source_name}</span>
        </div>
        <h3 className="mt-1 font-editorial text-base font-bold leading-snug group-hover:underline">
          <Link href={`/news/${article.slug}`}>{article.title}</Link>
        </h3>
        <time
          dateTime={article.published_at}
          className="mt-1 block text-xs"
          style={{ color: "var(--text-muted)" }}
        >
          {formatRelativeOrDate(article.published_at)}
        </time>
      </article>
    );
  }

  if (variant === "horizontal") {
    return (
      <article
        className="group flex flex-col gap-4 rounded-xl border p-4 transition-shadow hover:shadow-md sm:flex-row"
        style={{
          borderColor: "var(--border-color)",
          backgroundColor: "var(--bg-elevated)",
        }}
      >
        {article.image_url && (
          <Link
            href={`/news/${article.slug}`}
            className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg sm:w-48"
          >
            <img
              src={article.image_url}
              alt={article.image_alt || article.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        )}
        <div className="flex flex-1 flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span
                className="rounded px-2 py-0.5 uppercase tracking-wide"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--accent-primary)",
                }}
              >
                {sectionLabel}
              </span>
              {article.category_name && (
                <span style={{ color: "var(--text-muted)" }}>
                  {article.category_name}
                </span>
              )}
              {article.country && article.primary_section === "international" && (
                <span style={{ color: "var(--text-muted)" }}>
                  • {article.country}
                </span>
              )}
            </div>
            <h3 className="mt-2 font-editorial text-lg font-bold leading-snug group-hover:underline">
              <Link href={`/news/${article.slug}`}>{article.title}</Link>
            </h3>
            <p
              className="mt-1.5 line-clamp-2 text-sm leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {article.summary}
            </p>
          </div>
          <div
            className="mt-3 flex items-center justify-between text-xs"
            style={{ color: "var(--text-muted)" }}
          >
            <span>{article.source_name}</span>
            <time dateTime={article.published_at}>
              {formatRelativeOrDate(article.published_at)}
            </time>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      className="group flex h-full flex-col overflow-hidden rounded-xl border transition-shadow hover:shadow-md"
      style={{
        borderColor: "var(--border-color)",
        backgroundColor: "var(--bg-elevated)",
      }}
    >
      {article.image_url ? (
        <Link
          href={`/news/${article.slug}`}
          className="relative aspect-[16/9] w-full overflow-hidden"
        >
          <img
            src={article.image_url}
            alt={article.image_alt || article.title}
            loading={variant === "featured" ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
      ) : (
        <Link
          href={`/news/${article.slug}`}
          className="flex aspect-[16/9] w-full items-center justify-center px-6 text-center"
          style={{ backgroundColor: "var(--bg-surface)" }}
        >
          <span
            className="font-editorial text-lg font-bold"
            style={{ color: "var(--text-muted)" }}
          >
            GuruNEWS • {sectionLabel}
          </span>
        </Link>
      )}

      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span
              className="rounded px-2 py-0.5 uppercase tracking-wide"
              style={{
                backgroundColor: "var(--bg-surface)",
                color: "var(--accent-primary)",
              }}
            >
              {sectionLabel}
            </span>
            {article.category_name && (
              <span style={{ color: "var(--text-muted)" }}>
                {article.category_name}
              </span>
            )}
            {article.country && article.primary_section === "international" && (
              <span style={{ color: "var(--text-muted)" }}>
                • {article.country}
              </span>
            )}
          </div>

          <h3
            className={`mt-2.5 font-editorial font-bold leading-snug group-hover:underline ${
              variant === "featured" ? "text-xl sm:text-2xl" : "text-lg"
            }`}
          >
            <Link href={`/news/${article.slug}`}>{article.title}</Link>
          </h3>

          <p
            className="mt-2 line-clamp-3 text-sm leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            {article.summary}
          </p>
        </div>

        <div
          className="mt-4 flex items-center justify-between border-t pt-3 text-xs"
          style={{
            borderColor: "var(--border-color)",
            color: "var(--text-muted)",
          }}
        >
          <span className="font-medium truncate max-w-[60%]">
            {article.source_name}
          </span>
          <time dateTime={article.published_at}>
            {formatRelativeOrDate(article.published_at)}
          </time>
        </div>
      </div>
    </article>
  );
}
