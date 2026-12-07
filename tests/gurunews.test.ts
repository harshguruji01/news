import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { resetDbForTests } from "../src/lib/db";
import {
  encryptSecret,
  decryptSecret,
  maskSecret,
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
} from "../src/lib/crypto";
import { validateContentRights } from "../src/lib/ingestion/rights";
import { classifyArticle } from "../src/lib/ingestion/classifier";
import { ingestNormalizedArticles } from "../src/lib/ingestion/pipeline";
import {
  listPublishedArticles,
  getPublishedArticleBySlug,
} from "../src/lib/articles/queries";
import {
  buildArticlesSitemapXml,
  buildGoogleNewsSitemapXml,
  buildRssFeedXml,
  buildSectionSitemapXml,
  buildSitemapIndexXml,
} from "../src/lib/seo/sitemap";
import { verifySameOrigin } from "../src/lib/auth/csrf";
import { getProviderAdapter } from "../src/lib/news-api/adapters";
import type { NormalizedArticle } from "../src/lib/news-api/types";

function makeArticle(overrides: Partial<NormalizedArticle> = {}): NormalizedArticle {
  return {
    providerArticleId: `id-${Math.random().toString(36).slice(2)}`,
    title: "Reserve Bank of India announces new digital payment framework in Mumbai",
    summary: "The RBI unveiled updated UPI guidelines in India to improve settlement speed.",
    content: "",
    contentLicense: "summary_only",
    allowFullText: false,
    originalUrl: `https://example.com/news/${Math.random().toString(36).slice(2)}`,
    imageUrl: "https://example.com/image.jpg",
    imageCredit: "Example Press",
    imageAlt: "RBI Mumbai headquarters",
    sourceName: "Example India Daily",
    sourceDomain: "example.com",
    author: "Staff Reporter",
    categoryHint: "economy",
    countryHint: "IN",
    language: "en",
    publishedAt: new Date().toISOString(),
    isBreakingHint: false,
    ...overrides,
  };
}

describe("GuruNEWS Core Platform Tests", () => {
  beforeEach(() => {
    resetDbForTests(":memory:");
  });

  it("starts with zero fabricated articles on a fresh database", () => {
    const res = listPublishedArticles();
    assert.equal(res.total, 0);
    assert.deepEqual(res.articles, []);
  });

  it("encrypts, masks, and verifies secrets & session tokens safely", () => {
    const secret = "super-secret-news-api-key-12345";
    const encrypted = encryptSecret(secret);
    assert.equal(encrypted.includes(secret), false);
    assert.equal(decryptSecret(encrypted), secret);
    assert.match(maskSecret(secret), /^•+2345$/);

    const hash = hashPassword("StrongPass!99");
    assert.equal(verifyPassword("StrongPass!99", hash), true);
    assert.equal(verifyPassword("WrongPass", hash), false);

    const token = signSessionToken({
      userId: 1,
      email: "admin@webguruji.online",
      name: "Admin",
      role: "super_admin",
      exp: Date.now() + 60000,
    });
    const verified = verifySessionToken(token);
    assert.equal(verified?.email, "admin@webguruji.online");
    assert.equal(verifySessionToken(`${token}tampered`), null);
  });

  it("enforces URL safety, XSS sanitization, and copyright rules", () => {
    const unsafe = validateContentRights(
      makeArticle({ originalUrl: "javascript:alert(1)" })
    );
    assert.equal(unsafe.valid, false);

    const copyrighted = validateContentRights(
      makeArticle({
        title: "<b>India</b> Space Launch <script>alert(1)</script>",
        content: "Full copyrighted body text",
        allowFullText: true,
        contentLicense: "summary_only",
      })
    );
    assert.equal(copyrighted.valid, true);
    assert.equal(copyrighted.sanitized.title, "India Space Launch");
    assert.equal(copyrighted.sanitized.allowFullText, false);
    assert.equal(copyrighted.sanitized.content, "");
  });

  it("classifies National vs International accurately and flags ambiguous stories", () => {
    const indiaStory = classifyArticle(makeArticle());
    assert.equal(indiaStory.primarySection, "national");
    assert.equal(indiaStory.country, "India");
    assert.equal(indiaStory.needsReview, false);

    const foreignStoryFromIndianFeed = classifyArticle(
      makeArticle({
        title: "White House and Pentagon discuss NATO budget in Washington",
        summary: "United States lawmakers reviewed European defense commitments.",
        countryHint: "IN",
      })
    );
    assert.equal(foreignStoryFromIndianFeed.primarySection, "international");

    const ambiguous = classifyArticle(
      makeArticle({
        title: "Annual summit concludes with joint statement",
        summary: "Delegates met to discuss upcoming quarterly initiatives.",
        countryHint: "",
      })
    );
    assert.equal(ambiguous.needsReview, true);
  });

  it("deduplicates same-publisher stories while keeping independent reports", () => {
    const db = resetDbForTests(":memory:");
    const a1 = makeArticle({
      providerArticleId: "p-1",
      originalUrl: "https://pub1.com/story-1",
      title: "ISRO schedules next satellite mission from Sriharikota",
      sourceName: "Publisher One",
    });
    const a1Dup = makeArticle({
      providerArticleId: "p-1",
      originalUrl: "https://pub1.com/story-1",
      title: "ISRO schedules next satellite mission from Sriharikota",
      sourceName: "Publisher One",
    });
    const a2Independent = makeArticle({
      providerArticleId: "p-2",
      originalUrl: "https://pub2.com/story-1",
      title: "ISRO schedules next satellite mission from Sriharikota",
      sourceName: "Publisher Two",
    });

    const stats = ingestNormalizedArticles(db, null, [a1, a1Dup, a2Independent], "auto");
    assert.equal(stats.stored, 2);
    assert.equal(stats.duplicates, 1);
  });

  it("maintains XML sitemaps, 48h Google News eligibility, and unpublish removal", () => {
    const db = resetDbForTests(":memory:");
    const recent = makeArticle({
      title: "India & EU sign trade & tech pact <2026>",
      publishedAt: new Date().toISOString(),
    });
    const threeDaysAgo = new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString();
    const older = makeArticle({
      title: "Global climate summit wraps up in Berlin",
      summary: "European Union and United Nations delegates agreed on targets.",
      countryHint: "DE",
      publishedAt: threeDaysAgo,
    });

    ingestNormalizedArticles(db, null, [recent, older], "auto");

    const indexXml = buildSitemapIndexXml();
    assert.equal(indexXml.includes("<sitemapindex"), true);
    assert.equal(indexXml.includes("/news-sitemap.xml"), true);

    const articlesXml = buildArticlesSitemapXml(1);
    assert.equal(articlesXml.includes("india-eu-sign-trade-tech-pact-2026"), true);
    assert.equal(articlesXml.includes("global-climate-summit-wraps-up-in-berlin"), true);

    const nationalXml = buildSectionSitemapXml("national");
    assert.equal(nationalXml.includes("india-eu-sign-trade-tech-pact-2026"), true);
    assert.equal(nationalXml.includes("global-climate-summit-wraps-up-in-berlin"), false);

    const googleNewsXml = buildGoogleNewsSitemapXml();
    assert.equal(googleNewsXml.includes("India &amp; EU sign trade &amp; tech pact &lt;2026&gt;"), true);
    assert.equal(googleNewsXml.includes("Global climate summit wraps up in Berlin"), false);

    const rssXml = buildRssFeedXml();
    assert.equal(rssXml.includes('<rss version="2.0"'), true);

    // Unpublish the recent article and confirm immediate removal from sitemaps & public lookup
    db.prepare("UPDATE news_articles SET status = 'unpublished' WHERE title LIKE '%India%'").run();
    assert.equal(buildGoogleNewsSitemapXml().includes("India &amp; EU"), false);
    assert.equal(buildArticlesSitemapXml(1).includes("india-eu-sign-trade-tech-pact-2026"), false);
    assert.equal(getPublishedArticleBySlug("india-eu-sign-trade-tech-pact-2026").article, null);
  });

  it("validates same-origin CSRF protection on admin requests", () => {
    const validReq = new Request("https://news.webguruji.online/api/admin/articles", {
      method: "POST",
      headers: {
        host: "news.webguruji.online",
        origin: "https://news.webguruji.online",
      },
    });
    assert.equal(verifySameOrigin(validReq), true);

    const evilReq = new Request("https://news.webguruji.online/api/admin/articles", {
      method: "POST",
      headers: {
        host: "news.webguruji.online",
        origin: "https://evil.example.com",
      },
    });
    assert.equal(verifySameOrigin(evilReq), false);
  });

  it("normalizes FreeNewsApi.io /v1/news + /v1/details responses", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: string | URL) => {
      const url = String(input);
      if (url.includes("/v1/news")) {
        return new Response(
          JSON.stringify({
            data: [{ uuid: "ee1cab5b-77fe-44f5-952f-3c16e0786b7a", title: "India launches new mission" }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          data: {
            uuid: "ee1cab5b-77fe-44f5-952f-3c16e0786b7a",
            title: "India launches new mission",
            incipit: "ISRO confirmed successful launch from Sriharikota.",
            original_url: "https://example.in/isro-mission",
            thumbnail: "https://example.in/thumb.jpg",
            publisher: "India Science Desk",
            authors: ["Reporter A"],
            topics: ["science"],
            countries: ["IN"],
            languages: ["en"],
            published_at: "2026-12-07T10:00:00Z",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    try {
      const adapter = getProviderAdapter("freenewsapi");
      const result = await adapter.fetchHeadlines({
        apiKey: "test-key",
        baseUrl: "https://api.freenewsapi.io",
        country: "in",
      });
      assert.equal(result.articles.length, 1);
      assert.equal(result.articles[0].providerArticleId, "ee1cab5b-77fe-44f5-952f-3c16e0786b7a");
      assert.equal(result.articles[0].originalUrl, "https://example.in/isro-mission");
      assert.equal(result.articles[0].sourceName, "India Science Desk");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("normalizes SerpApi Google News responses", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      return new Response(
        JSON.stringify({
          news_results: [
            {
              title: "ISRO plans deep space mission",
              link: "https://example.in/isro-deep-space",
              snippet: "Indian space agency outlines roadmap.",
              source: { name: "Space India", authors: ["Desk"] },
              thumbnail: "https://example.in/space.jpg",
              iso_date: "2026-12-07T11:00:00Z",
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    try {
      const adapter = getProviderAdapter("serpapi");
      const result = await adapter.fetchHeadlines({
        apiKey: "secret_api_key",
        baseUrl: "https://serpapi.com",
        query: "space",
        country: "in",
      });
      assert.equal(result.articles.length, 1);
      assert.equal(result.articles[0].title, "ISRO plans deep space mission");
      assert.equal(result.articles[0].sourceName, "Space India");
      assert.equal(result.articles[0].author, "Desk");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
