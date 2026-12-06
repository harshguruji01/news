import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the GuruNEWS editorial and technical team.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-6">
      <h1 className="font-editorial text-3xl font-bold sm:text-4xl">Contact GuruNEWS</h1>
      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        For editorial inquiries, source attribution corrections, copyright requests, or technical
        feedback regarding GuruNEWS (https://news.webguruji.online), please reach out to the
        HarshGuruJi editorial desk.
      </p>
      <div className="rounded-xl border p-6 space-y-3" style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}>
        <p className="text-sm"><strong>Platform:</strong> GuruNEWS by HarshGuruJi</p>
        <p className="text-sm"><strong>Editorial &amp; Corrections Email:</strong> editorial@webguruji.online</p>
        <p className="text-sm"><strong>Website:</strong> https://news.webguruji.online</p>
      </div>
    </div>
  );
}
