import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Editorial Policy",
  description: "GuruNEWS Editorial, Classification, Attribution, and Corrections Policy.",
  alternates: { canonical: "/editorial-policy" },
};

export default function EditorialPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-5">
      <h1 className="font-editorial text-3xl font-bold sm:text-4xl">Editorial Policy</h1>
      <p className="leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        GuruNEWS upholds strict journalistic integrity, copyright compliance, and transparent
        source attribution.
      </p>
      <ul className="list-disc pl-6 space-y-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        <li><strong>No Fabricated Content:</strong> We never invent headlines, quotes, statistics, authors, or publication dates.</li>
        <li><strong>National vs. International Classification:</strong> Stories are classified using provider metadata, country context, and editorial review—ambiguous stories are held for human review.</li>
        <li><strong>Breaking News Discipline:</strong> The Breaking label is applied only when verified by the source or an authorized GuruNEWS editor.</li>
        <li><strong>Corrections:</strong> Material corrections to published articles are logged in our revision history and accompanied by a visible correction notice.</li>
      </ul>
    </div>
  );
}
