import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy Policy for GuruNEWS — free public news without mandatory registration.",
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-5">
      <h1 className="font-editorial text-3xl font-bold sm:text-4xl">Privacy Policy</h1>
      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        GuruNEWS is committed to reader privacy. You can read all public news articles on
        https://news.webguruji.online without creating an account, signing in, or sharing your
        email address.
      </p>
      <h2 className="font-editorial text-xl font-bold">Information We Store</h2>
      <ul className="list-disc pl-6 space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        <li><strong>Local Preferences:</strong> Your light/dark theme choice and recent search terms are stored locally in your browser&apos;s storage and are never tied to a personal profile.</li>
        <li><strong>Aggregated Analytics:</strong> We record anonymous article view counts, device category (mobile/tablet/desktop), and section popularity without storing personally identifiable information (PII).</li>
        <li><strong>Administrative Sessions:</strong> HttpOnly security cookies are used exclusively for authorized editorial administrators logging into <code>/admin</code>.</li>
      </ul>
    </div>
  );
}
