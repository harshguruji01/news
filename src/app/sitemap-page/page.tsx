import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { getActiveCategories } from "@/lib/articles/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "HTML Sitemap",
  description: "Browse all sections, categories, and XML sitemaps on GuruNEWS.",
  alternates: { canonical: "/sitemap-page" },
};

export default function HtmlSitemapPage() {
  const categories = getActiveCategories();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      <header>
        <h1 className="font-editorial text-3xl font-bold sm:text-4xl">GuruNEWS Sitemap</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          Explore all primary sections, editorial categories, and machine-readable XML sitemaps.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        <section>
          <h2 className="font-editorial text-xl font-bold mb-3">Primary Sections</h2>
          <ul className="space-y-2 text-sm">
            <li><Link href="/" className="hover:underline">Home</Link></li>
            <li><Link href="/national" className="hover:underline">National News (India)</Link></li>
            <li><Link href="/international" className="hover:underline">International News (World)</Link></li>
            <li><Link href="/latest" className="hover:underline">Latest News</Link></li>
            <li><Link href="/trending" className="hover:underline">Trending News</Link></li>
            <li><Link href="/search" className="hover:underline">Search News</Link></li>
          </ul>
        </section>

        <section>
          <h2 className="font-editorial text-xl font-bold mb-3">Editorial Categories</h2>
          <ul className="space-y-2 text-sm">
            {categories.map((cat) => (
              <li key={cat.id}>
                <Link href={`/category/${cat.slug}`} className="hover:underline">
                  {cat.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="font-editorial text-xl font-bold mb-3">XML Sitemaps &amp; Feeds</h2>
          <ul className="space-y-2 text-sm">
            <li><a href="/sitemap.xml" className="hover:underline">Main Sitemap Index (/sitemap.xml)</a></li>
            <li><a href="/news-sitemap.xml" className="hover:underline">Google News Sitemap (/news-sitemap.xml)</a></li>
            <li><a href="/sitemaps/national.xml" className="hover:underline">National Sitemap</a></li>
            <li><a href="/sitemaps/international.xml" className="hover:underline">International Sitemap</a></li>
            <li><a href="/rss.xml" className="hover:underline">RSS Feed (/rss.xml)</a></li>
            <li><a href="/robots.txt" className="hover:underline">robots.txt</a></li>
          </ul>
        </section>

        <section>
          <h2 className="font-editorial text-xl font-bold mb-3">Information &amp; Policies</h2>
          <ul className="space-y-2 text-sm">
            <li><Link href="/about" className="hover:underline">About GuruNEWS</Link></li>
            <li><Link href="/editorial-policy" className="hover:underline">Editorial Policy</Link></li>
            <li><Link href="/contact" className="hover:underline">Contact</Link></li>
            <li><Link href="/privacy-policy" className="hover:underline">Privacy Policy</Link></li>
            <li><Link href="/terms-of-service" className="hover:underline">Terms of Service</Link></li>
          </ul>
        </section>
      </div>
    </div>
  );
}
