"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Pause, Play, Radio } from "lucide-react";

export interface TickerItem {
  id: number;
  title: string;
  slug: string;
}

export function BreakingTicker({ items }: { items: TickerItem[] }) {
  const [paused, setPaused] = useState(false);

  // Only display when verified breaking news exists
  if (!items || items.length === 0) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Breaking News Ticker"
      className="border-b"
      style={{
        borderColor: "var(--border-color)",
        backgroundColor: "var(--bg-surface)",
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white"
          style={{ backgroundColor: "var(--accent-secondary)" }}
        >
          <Radio className="h-3.5 w-3.5 animate-pulse" />
          Breaking
        </span>

        <div className="ticker-container relative flex-1 overflow-hidden">
          <div className="animate-ticker gap-8" data-paused={paused}>
            {[...items, ...items].map((item, idx) => (
              <Link
                key={`${item.id}-${idx}`}
                href={`/news/${item.slug}`}
                className="shrink-0 text-sm font-medium hover:underline whitespace-nowrap"
                style={{ color: "var(--text-primary)" }}
              >
                {item.title}
              </Link>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Resume breaking news ticker" : "Pause breaking news ticker"}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border text-xs"
          style={{
            borderColor: "var(--border-color)",
            color: "var(--text-secondary)",
          }}
        >
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}
