"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

export function ShareButtons({
  articleId,
  section,
  categorySlug,
  title,
  url,
}: {
  articleId: number;
  section: string;
  categorySlug: string;
  title: string;
  url: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const deviceType = window.innerWidth < 768 ? "mobile" : window.innerWidth < 1024 ? "tablet" : "desktop";
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        articleId,
        section,
        categorySlug,
        referrer: document.referrer ? new URL(document.referrer).hostname : "direct",
        deviceType,
      }),
    }).catch(() => {});
  }, [articleId, section, categorySlug]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // user cancelled share
      }
    }
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Share this article">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-opacity hover:opacity-80"
        style={{
          borderColor: "var(--border-color)",
          backgroundColor: "var(--bg-surface)",
        }}
      >
        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
        {copied ? "Copied" : "Copy Link"}
      </button>

      <a
        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-semibold hover:opacity-80"
        style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
      >
        WhatsApp
      </a>

      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-semibold hover:opacity-80"
        style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
      >
        X / Twitter
      </a>

      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-semibold hover:opacity-80"
        style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
      >
        Facebook
      </a>

      <button
        type="button"
        onClick={handleNativeShare}
        className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold hover:opacity-80"
        style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
      >
        <Share2 className="h-3.5 w-3.5" /> Share
      </button>
    </div>
  );
}
