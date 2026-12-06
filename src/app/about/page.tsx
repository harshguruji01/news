import React from "react";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About GuruNEWS",
  description: "Learn about GuruNEWS by HarshGuruJi — Your World. Your News. Your Knowledge.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-editorial text-3xl font-bold sm:text-4xl">About GuruNEWS</h1>
      <p className="text-lg font-medium" style={{ color: "var(--accent-primary)" }}>
        Your World. Your News. Your Knowledge.
      </p>
      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        GuruNEWS is an independent digital news aggregation and editorial platform developed by{" "}
        <strong>HarshGuruJi</strong> (https://news.webguruji.online). Our mission is to make
        verified National (India) and International journalism accessible to everyone in a fast,
        clean, distraction-free reading experience.
      </p>
      <h2 className="font-editorial text-2xl font-bold pt-2">100% Free Public Access</h2>
      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        Readers never need to create an account, log in, or pay a subscription fee to read
        National, International, Latest, or Trending news on GuruNEWS.
      </p>
      <div className="pt-4 flex flex-wrap gap-3">
        <Link href="/national" className="rounded-lg border px-4 py-2 text-sm font-semibold" style={{ borderColor: "var(--border-color)" }}>
          Browse National News
        </Link>
        <Link href="/international" className="rounded-lg border px-4 py-2 text-sm font-semibold" style={{ borderColor: "var(--border-color)" }}>
          Browse International News
        </Link>
        <Link href="/editorial-policy" className="rounded-lg border px-4 py-2 text-sm font-semibold" style={{ borderColor: "var(--border-color)" }}>
          Read Editorial Policy
        </Link>
      </div>
    </div>
  );
}
