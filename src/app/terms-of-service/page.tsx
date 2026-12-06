import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of Service for GuruNEWS by HarshGuruJi.",
  alternates: { canonical: "/terms-of-service" },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-5">
      <h1 className="font-editorial text-3xl font-bold sm:text-4xl">Terms of Service</h1>
      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        By accessing GuruNEWS (https://news.webguruji.online), you agree to use the platform for
        lawful, personal, and informational purposes.
      </p>
      <h2 className="font-editorial text-xl font-bold">Third-Party Publisher Rights</h2>
      <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        Headlines, summaries, and images retrieved via authorized news APIs remain the intellectual
        property of their respective publishers and photographers. GuruNEWS displays clear source
        attribution and links directly to original reports.
      </p>
    </div>
  );
}
