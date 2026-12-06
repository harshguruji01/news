import React from "react";
import Link from "next/link";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="mt-16 border-t"
      style={{
        borderColor: "var(--border-color)",
        backgroundColor: "var(--bg-surface)",
      }}
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link href="/" className="font-editorial text-2xl font-bold tracking-tight">
              Guru<span style={{ color: "var(--accent-primary)" }}>NEWS</span>
            </Link>
            <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
              Your World. Your News. Your Knowledge.
            </p>
            <p className="mt-3 text-xs" style={{ color: "var(--text-muted)" }}>
              Free, open-access National (India) and International journalism portal.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              News Sections
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/national" className="hover:underline">National News (India)</Link></li>
              <li><Link href="/international" className="hover:underline">International News</Link></li>
              <li><Link href="/latest" className="hover:underline">Latest News</Link></li>
              <li><Link href="/trending" className="hover:underline">Trending Stories</Link></li>
              <li><Link href="/search" className="hover:underline">Search News</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Categories
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/category/politics" className="hover:underline">Politics</Link></li>
              <li><Link href="/category/business" className="hover:underline">Business & Economy</Link></li>
              <li><Link href="/category/technology" className="hover:underline">Technology</Link></li>
              <li><Link href="/category/science" className="hover:underline">Science & Education</Link></li>
              <li><Link href="/category/sports" className="hover:underline">Sports</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Publication & Policies
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/about" className="hover:underline">About GuruNEWS</Link></li>
              <li><Link href="/editorial-policy" className="hover:underline">Editorial Policy</Link></li>
              <li><Link href="/contact" className="hover:underline">Contact</Link></li>
              <li><Link href="/privacy-policy" className="hover:underline">Privacy Policy</Link></li>
              <li><Link href="/terms-of-service" className="hover:underline">Terms of Service</Link></li>
              <li><Link href="/sitemap-page" className="hover:underline">HTML Sitemap</Link></li>
              <li><a href="/sitemap.xml" className="hover:underline">XML Sitemap</a></li>
              <li><a href="/rss.xml" className="hover:underline">RSS Feed</a></li>
            </ul>
          </div>
        </div>

        <div
          className="mt-10 flex flex-col items-center justify-between gap-4 border-t pt-6 text-xs sm:flex-row"
          style={{
            borderColor: "var(--border-color)",
            color: "var(--text-muted)",
          }}
        >
          <p>© {year} GuruNEWS by HarshGuruJi. All rights reserved.</p>
          <p>
            Public news access is 100% free — no login or subscription required.
          </p>
        </div>
      </div>
    </footer>
  );
}
