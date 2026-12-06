import type { NormalizedArticle } from "../news-api/types";

export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function stripHtmlTags(input: string): string {
  if (!input) return "";
  return input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/?[a-zA-Z][^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function canonicalizeUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    const trackingParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "fbclid",
      "gclid",
      "ref",
    ];
    for (const p of trackingParams) {
      parsed.searchParams.delete(p);
    }
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return rawUrl.trim();
  }
}

export interface RightsValidationResult {
  valid: boolean;
  reason?: string;
  sanitized: NormalizedArticle;
}

export function validateContentRights(
  article: NormalizedArticle
): RightsValidationResult {
  const title = stripHtmlTags(article.title);
  if (!title || title.length < 8) {
    return { valid: false, reason: "Missing or too-short headline", sanitized: article };
  }

  if (!isSafeHttpUrl(article.originalUrl)) {
    return { valid: false, reason: "Invalid or unsafe original_url", sanitized: article };
  }

  const sourceName = stripHtmlTags(article.sourceName);
  if (!sourceName) {
    return { valid: false, reason: "Missing publisher/source attribution", sanitized: article };
  }

  const parsedDate = new Date(article.publishedAt);
  if (Number.isNaN(parsedDate.getTime())) {
    return { valid: false, reason: "Invalid publishedAt timestamp", sanitized: article };
  }

  const safeImageUrl = isSafeHttpUrl(article.imageUrl) ? article.imageUrl.trim() : "";
  const rawSummary = stripHtmlTags(article.summary);
  const summary =
    rawSummary.length > 500 ? `${rawSummary.slice(0, 497).trim()}...` : rawSummary;

  // Respect copyright: never store/publish full copyrighted text unless explicitly licensed
  const allowFullText =
    article.allowFullText &&
    (article.contentLicense === "licensed_full_text" ||
      article.contentLicense === "public_domain");
  const content = allowFullText ? stripHtmlTags(article.content) : "";

  return {
    valid: true,
    sanitized: {
      ...article,
      title,
      summary: summary || title,
      content,
      allowFullText,
      contentLicense: allowFullText ? article.contentLicense : "summary_only",
      originalUrl: canonicalizeUrl(article.originalUrl),
      imageUrl: safeImageUrl,
      imageCredit: stripHtmlTags(article.imageCredit) || sourceName,
      imageAlt: stripHtmlTags(article.imageAlt) || title,
      sourceName,
      author: stripHtmlTags(article.author),
      publishedAt: parsedDate.toISOString(),
    },
  };
}
