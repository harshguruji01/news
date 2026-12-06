"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Database,
  Edit3,
  FileText,
  Globe,
  Image as ImageIcon,
  LogOut,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Tags,
  XCircle,
} from "lucide-react";

type TabKey =
  | "overview"
  | "articles"
  | "taxonomy"
  | "media"
  | "analytics"
  | "api"
  | "sitemaps"
  | "logs";

interface OverviewData {
  user: { email: string; name: string; role: string };
  counts: {
    total: number;
    national: number;
    international: number;
    published: number;
    pending_review: number;
    rejected: number;
    unpublished: number;
    featured: number;
    breaking: number;
    total_views: number;
  };
  publishingMode: "auto" | "review";
  syncLogs: Array<{
    id: number;
    provider_slug: string;
    status: string;
    records_fetched: number;
    records_stored: number;
    duplicates_skipped: number;
    error_message: string;
    duration_ms: number;
    created_at: string;
  }>;
  sitemapLogs: Array<{
    id: number;
    sitemap_type: string;
    url_count: number;
    is_valid_xml: number;
    generated_at: string;
  }>;
  auditLogs: Array<{
    id: number;
    admin_email: string;
    action: string;
    entity_type: string;
    entity_id: string;
    created_at: string;
  }>;
}

interface AdminArticle {
  id: number;
  title: string;
  summary: string;
  slug: string;
  source_name: string;
  primary_section: "national" | "international";
  category_id: number | null;
  category_name: string | null;
  status: string;
  is_featured: number;
  is_breaking: number;
  correction_note: string;
  published_at: string;
  view_count: number;
}

interface TaxonomyData {
  categories: Array<{
    id: number;
    name: string;
    slug: string;
    primary_section: string;
    is_active: number;
    article_count: number;
  }>;
  sources: Array<{
    id: number;
    name: string;
    domain: string;
    country: string;
    is_enabled: number;
    article_count: number;
  }>;
  media: Array<{
    id: number;
    title: string;
    slug: string;
    image_url: string;
    image_credit: string;
    image_alt: string;
    source_name: string;
  }>;
  analytics: {
    sectionViews: Array<{ primary_section: string; views: number; count: number }>;
    topArticles: Array<{
      id: number;
      title: string;
      slug: string;
      primary_section: string;
      source_name: string;
      view_count: number;
    }>;
    deviceStats: Array<{ device_type: string; count: number }>;
  };
}

interface ProviderInfo {
  id: number;
  name: string;
  slug: string;
  base_url: string;
  has_api_key: boolean;
  masked_api_key: string;
  is_enabled: boolean;
  sync_interval_min: number;
  last_sync_at: string | null;
  last_status: string | null;
  last_error: string | null;
}

export function AdminDashboardClient() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [articles, setArticles] = useState<AdminArticle[]>([]);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [busyMsg, setBusyMsg] = useState("");
  const [apiKeysInput, setApiKeysInput] = useState<Record<string, string>>({});
  const [taxonomy, setTaxonomy] = useState<TaxonomyData | null>(null);
  const [editingArticle, setEditingArticle] = useState<AdminArticle | null>(null);
  const [editRevisions, setEditRevisions] = useState<
    Array<{ id: number; editor_name: string; correction_note: string; created_at: string }>
  >([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newSection, setNewSection] = useState<"national" | "international">("national");
  const [newSource, setNewSource] = useState("GuruNEWS Editorial Desk");
  const [newOriginalUrl, setNewOriginalUrl] = useState("https://news.webguruji.online");

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    if (res.ok) {
      setOverview((await res.json()) as OverviewData);
    }
  }, [router]);

  const loadArticles = useCallback(async () => {
    const qs = new URLSearchParams();
    if (statusFilter) qs.set("status", statusFilter);
    if (sectionFilter) qs.set("section", sectionFilter);
    const res = await fetch(`/api/admin/articles?${qs.toString()}`);
    if (res.ok) {
      const data = (await res.json()) as { articles: AdminArticle[] };
      setArticles(data.articles);
    }
  }, [statusFilter, sectionFilter]);

  const loadProviders = useCallback(async () => {
    const res = await fetch("/api/admin/providers");
    if (res.ok) {
      const data = (await res.json()) as { providers: ProviderInfo[] };
      setProviders(data.providers);
    }
  }, []);

  const loadTaxonomy = useCallback(async () => {
    const res = await fetch("/api/admin/taxonomy");
    if (res.ok) {
      setTaxonomy((await res.json()) as TaxonomyData);
    }
  }, []);

  useEffect(() => {
    loadOverview();
    loadProviders();
  }, [loadOverview, loadProviders]);

  useEffect(() => {
    if (tab === "articles") {
      loadArticles();
    } else if (tab === "taxonomy" || tab === "media" || tab === "analytics") {
      loadTaxonomy();
    }
  }, [tab, loadArticles, loadTaxonomy]);

  const openEditModal = async (article: AdminArticle) => {
    setEditingArticle({ ...article });
    const res = await fetch(`/api/admin/articles/${article.id}/revisions`);
    if (res.ok) {
      const data = (await res.json()) as {
        revisions: Array<{ id: number; editor_name: string; correction_note: string; created_at: string }>;
      };
      setEditRevisions(data.revisions);
    } else {
      setEditRevisions([]);
    }
  };

  const handleCreateArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyMsg("Publishing editorial article...");
    try {
      const res = await fetch("/api/admin/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle,
          summary: newSummary,
          primary_section: newSection,
          source_name: newSource,
          original_url: newOriginalUrl,
          status: "published",
        }),
      });
      if (res.ok) {
        setShowCreateModal(false);
        setNewTitle("");
        setNewSummary("");
        await Promise.all([loadArticles(), loadOverview()]);
        setBusyMsg("Editorial article published and sitemaps updated.");
      } else {
        const err = (await res.json()) as { error?: string };
        setBusyMsg(err.error || "Failed to create article.");
      }
    } finally {
      setTimeout(() => setBusyMsg(""), 4000);
    }
  };

  const updateArticle = async (id: number, patch: Record<string, unknown>) => {
    setBusyMsg("Updating article...");
    try {
      const res = await fetch(`/api/admin/articles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        await Promise.all([loadArticles(), loadOverview()]);
        setBusyMsg("Article updated and sitemaps invalidated.");
      }
    } finally {
      setTimeout(() => setBusyMsg(""), 3000);
    }
  };

  const saveProvider = async (slug: string, patch: Record<string, unknown>) => {
    setBusyMsg(`Saving ${slug} configuration...`);
    try {
      const res = await fetch("/api/admin/providers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, ...patch }),
      });
      if (res.ok) {
        setApiKeysInput((prev) => ({ ...prev, [slug]: "" }));
        await loadProviders();
        setBusyMsg("Provider configuration saved securely.");
      }
    } finally {
      setTimeout(() => setBusyMsg(""), 3000);
    }
  };

  const triggerSync = async (providerSlug?: string) => {
    setBusyMsg("Running News API sync...");
    try {
      const res = await fetch("/api/admin/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerSlug }),
      });
      const data = (await res.json()) as {
        summary?: { status: string; recordsStored: number; errorMessage?: string };
      };
      await Promise.all([loadOverview(), loadProviders(), loadArticles()]);
      if (data.summary) {
        setBusyMsg(
          `Sync ${data.summary.status}: ${data.summary.recordsStored} stored. ${data.summary.errorMessage || ""}`
        );
      }
    } finally {
      setTimeout(() => setBusyMsg(""), 5000);
    }
  };

  const regenerateSitemaps = async () => {
    setBusyMsg("Regenerating & validating XML sitemaps...");
    try {
      const res = await fetch("/api/admin/sitemaps/regenerate", { method: "POST" });
      if (res.ok) {
        await loadOverview();
        setBusyMsg("Sitemaps regenerated and validated.");
      }
    } finally {
      setTimeout(() => setBusyMsg(""), 3000);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
  };

  if (!overview) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-sm" style={{ color: "var(--text-muted)" }}>
        Loading GuruNEWS Management Console...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Admin Header */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5"
        style={{
          borderColor: "var(--border-color)",
          backgroundColor: "var(--bg-surface)",
        }}
      >
        <div>
          <span
            className="text-xs font-bold uppercase tracking-widest"
            style={{ color: "var(--accent-primary)" }}
          >
            GURUNEWS MANAGEMENT
          </span>
          <h1 className="font-editorial text-2xl font-bold sm:text-3xl">
            Editorial &amp; API Control Center
          </h1>
          <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
            Signed in as {overview.user.name} ({overview.user.role})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => triggerSync()}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-contrast)",
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Sync News Now
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold"
            style={{ borderColor: "var(--border-color)" }}
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {busyMsg && (
        <div
          role="status"
          className="rounded-lg border px-4 py-2.5 text-sm font-medium"
          style={{
            borderColor: "var(--accent-primary)",
            backgroundColor: "var(--bg-surface)",
          }}
        >
          {busyMsg}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b pb-3" style={{ borderColor: "var(--border-color)" }}>
        {(
          [
            { key: "overview", label: "Overview", icon: Activity },
            { key: "articles", label: "Articles & Review", icon: FileText },
            { key: "taxonomy", label: "Categories & Sources", icon: Tags },
            { key: "media", label: "Media Library", icon: ImageIcon },
            { key: "analytics", label: "Analytics", icon: BarChart3 },
            { key: "api", label: "API Configuration", icon: Settings },
            { key: "sitemaps", label: "Sitemaps & SEO", icon: Globe },
            { key: "logs", label: "Sync & Audit Logs", icon: ShieldCheck },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors"
              style={{
                backgroundColor: active ? "var(--accent-primary)" : "var(--bg-surface)",
                color: active ? "var(--accent-contrast)" : "var(--text-primary)",
              }}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {tab === "overview" && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { label: "Total Articles", value: overview.counts.total ?? 0 },
            { label: "Published", value: overview.counts.published ?? 0 },
            { label: "National (India)", value: overview.counts.national ?? 0 },
            { label: "International", value: overview.counts.international ?? 0 },
            { label: "Pending Review", value: overview.counts.pending_review ?? 0 },
            { label: "Featured", value: overview.counts.featured ?? 0 },
            { label: "Breaking", value: overview.counts.breaking ?? 0 },
            { label: "Rejected", value: overview.counts.rejected ?? 0 },
            { label: "Unpublished", value: overview.counts.unpublished ?? 0 },
            { label: "Total Views", value: overview.counts.total_views ?? 0 },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border p-4"
              style={{
                borderColor: "var(--border-color)",
                backgroundColor: "var(--bg-elevated)",
              }}
            >
              <p className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
                {stat.label}
              </p>
              <p className="mt-1 font-editorial text-2xl font-bold">{stat.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Articles Management Tab */}
      {tab === "articles" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Filter articles by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
            >
              <option value="">All Statuses</option>
              <option value="published">Published</option>
              <option value="pending_review">Pending Review</option>
              <option value="unpublished">Unpublished</option>
              <option value="rejected">Rejected</option>
              <option value="archived">Archived</option>
            </select>

            <select
              aria-label="Filter articles by section"
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
            >
              <option value="">National &amp; International</option>
              <option value="national">National</option>
              <option value="international">International</option>
            </select>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold"
              style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-contrast)" }}
            >
              <Plus className="h-3.5 w-3.5" /> New Editorial Story
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--border-color)" }}>
            <table className="w-full text-left text-sm">
              <thead style={{ backgroundColor: "var(--bg-surface)" }}>
                <tr>
                  <th className="px-4 py-3 font-semibold">Headline</th>
                  <th className="px-4 py-3 font-semibold">Section</th>
                  <th className="px-4 py-3 font-semibold">Source</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--border-color)" }}>
                {articles.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center" style={{ color: "var(--text-muted)" }}>
                      No articles found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  articles.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 max-w-md">
                        <p className="font-medium line-clamp-2">{a.title}</p>
                        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                          /news/{a.slug} · {a.view_count} views
                        </p>
                      </td>
                      <td className="px-4 py-3 capitalize">{a.primary_section}</td>
                      <td className="px-4 py-3">{a.source_name}</td>
                      <td className="px-4 py-3">
                        <span className="rounded px-2 py-0.5 text-xs font-semibold uppercase" style={{ backgroundColor: "var(--bg-surface)" }}>
                          {a.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {a.status !== "published" && (
                            <button
                              type="button"
                              onClick={() => updateArticle(a.id, { status: "published" })}
                              className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-medium text-emerald-600"
                              style={{ borderColor: "var(--border-color)" }}
                            >
                              <CheckCircle2 className="h-3 w-3" /> Publish
                            </button>
                          )}
                          {a.status === "published" && (
                            <button
                              type="button"
                              onClick={() => updateArticle(a.id, { status: "unpublished" })}
                              className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-medium"
                              style={{ borderColor: "var(--border-color)" }}
                            >
                              <XCircle className="h-3 w-3" /> Unpublish
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => updateArticle(a.id, { is_featured: !a.is_featured })}
                            className="rounded border px-2 py-1 text-xs"
                            style={{ borderColor: "var(--border-color)" }}
                          >
                            {a.is_featured ? "Unfeature" : "Feature"}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateArticle(a.id, { is_breaking: !a.is_breaking })}
                            className="rounded border px-2 py-1 text-xs"
                            style={{ borderColor: "var(--border-color)" }}
                          >
                            {a.is_breaking ? "Unmark Breaking" : "Mark Breaking"}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(a)}
                            className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs"
                            style={{ borderColor: "var(--border-color)" }}
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Taxonomy Tab */}
      {tab === "taxonomy" && taxonomy && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border p-5" style={{ borderColor: "var(--border-color)" }}>
            <h2 className="font-bold mb-3">Editorial Categories ({taxonomy.categories.length})</h2>
            <div className="space-y-2 text-sm">
              {taxonomy.categories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between border-b pb-2" style={{ borderColor: "var(--border-color)" }}>
                  <div>
                    <span className="font-medium">{cat.name}</span>
                    <span className="ml-2 text-xs" style={{ color: "var(--text-muted)" }}>
                      ({cat.article_count} articles)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch("/api/admin/taxonomy", {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ type: "category", id: cat.id, is_active: !cat.is_active }),
                      });
                      loadTaxonomy();
                    }}
                    className="rounded border px-2.5 py-1 text-xs"
                    style={{ borderColor: "var(--border-color)" }}
                  >
                    {cat.is_active ? "Active" : "Disabled"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border p-5" style={{ borderColor: "var(--border-color)" }}>
            <h2 className="font-bold mb-3">Publishers &amp; Sources ({taxonomy.sources.length})</h2>
            <div className="space-y-2 text-sm">
              {taxonomy.sources.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Sources appear automatically as articles are ingested or created.
                </p>
              ) : (
                taxonomy.sources.map((src) => (
                  <div key={src.id} className="flex items-center justify-between border-b pb-2" style={{ borderColor: "var(--border-color)" }}>
                    <div>
                      <span className="font-medium">{src.name}</span>
                      <span className="ml-2 text-xs" style={{ color: "var(--text-muted)" }}>
                        {src.country} · {src.article_count} articles
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/taxonomy", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ type: "source", id: src.id, is_enabled: !src.is_enabled }),
                        });
                        loadTaxonomy();
                      }}
                      className="rounded border px-2.5 py-1 text-xs"
                      style={{ borderColor: "var(--border-color)" }}
                    >
                      {src.is_enabled ? "Enabled" : "Blocked"}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Media Library Tab */}
      {tab === "media" && taxonomy && (
        <div className="rounded-xl border p-5" style={{ borderColor: "var(--border-color)" }}>
          <h2 className="font-bold mb-4">Media Library &amp; Image Attribution ({taxonomy.media.length})</h2>
          {taxonomy.media.length === 0 ? (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              No article images indexed yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {taxonomy.media.map((m) => (
                <div key={m.id} className="overflow-hidden rounded-xl border" style={{ borderColor: "var(--border-color)" }}>
                  <img src={m.image_url} alt={m.image_alt || m.title} className="h-40 w-full object-cover" />
                  <div className="p-3 text-xs space-y-1">
                    <p className="font-semibold line-clamp-1">{m.title}</p>
                    <p style={{ color: "var(--text-muted)" }}>Credit: {m.image_credit || m.source_name}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Analytics Tab */}
      {tab === "analytics" && taxonomy && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border p-5 space-y-3" style={{ borderColor: "var(--border-color)" }}>
            <h2 className="font-bold">National vs International Readership</h2>
            {taxonomy.analytics.sectionViews.map((s) => (
              <div key={s.primary_section} className="flex justify-between text-sm border-b pb-2" style={{ borderColor: "var(--border-color)" }}>
                <span className="capitalize font-medium">{s.primary_section}</span>
                <span>{s.views ?? 0} views ({s.count} published)</span>
              </div>
            ))}
            <h3 className="font-bold pt-2">Device Breakdown</h3>
            {taxonomy.analytics.deviceStats.map((d) => (
              <div key={d.device_type} className="flex justify-between text-xs">
                <span className="capitalize">{d.device_type}</span>
                <span>{d.count} events</span>
              </div>
            ))}
          </div>

          <div className="rounded-xl border p-5 space-y-2" style={{ borderColor: "var(--border-color)" }}>
            <h2 className="font-bold mb-2">Most Read Articles</h2>
            {taxonomy.analytics.topArticles.map((a) => (
              <div key={a.id} className="flex justify-between gap-2 text-xs border-b pb-2" style={{ borderColor: "var(--border-color)" }}>
                <span className="line-clamp-1 font-medium">{a.title}</span>
                <span className="shrink-0 font-semibold">{a.view_count} views</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Editorial Story Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleCreateArticle}
            className="w-full max-w-lg rounded-2xl border p-6 space-y-4"
            style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-primary)" }}
          >
            <h2 className="font-editorial text-xl font-bold">Publish Editorial Story</h2>
            <input
              type="text"
              required
              placeholder="Headline..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
            />
            <textarea
              required
              rows={3}
              placeholder="Short factual summary..."
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newSection}
                onChange={(e) => setNewSection(e.target.value as "national" | "international")}
                className="rounded-lg border px-3 py-2 text-sm"
                style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
              >
                <option value="national">National (India)</option>
                <option value="international">International</option>
              </select>
              <input
                type="text"
                required
                placeholder="Publisher / Source"
                value={newSource}
                onChange={(e) => setNewSource(e.target.value)}
                className="rounded-lg border px-3 py-2 text-sm"
                style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
              />
            </div>
            <input
              type="url"
              required
              placeholder="Original Source URL"
              value={newOriginalUrl}
              onChange={(e) => setNewOriginalUrl(e.target.value)}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: "var(--border-color)" }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg px-4 py-2 text-xs font-semibold"
                style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-contrast)" }}
              >
                Publish Story
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit & Correction Modal */}
      {editingArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border p-6 space-y-4"
            style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-primary)" }}
          >
            <h2 className="font-editorial text-xl font-bold">Edit Article &amp; Corrections</h2>
            <input
              type="text"
              value={editingArticle.title}
              onChange={(e) => setEditingArticle({ ...editingArticle, title: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
            />
            <textarea
              rows={3}
              value={editingArticle.summary}
              onChange={(e) => setEditingArticle({ ...editingArticle, summary: e.target.value })}
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={editingArticle.slug}
                onChange={(e) => setEditingArticle({ ...editingArticle, slug: e.target.value })}
                className="rounded-lg border px-3 py-2 text-sm"
                style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
              />
              <select
                value={editingArticle.primary_section}
                onChange={(e) =>
                  setEditingArticle({
                    ...editingArticle,
                    primary_section: e.target.value as "national" | "international",
                  })
                }
                className="rounded-lg border px-3 py-2 text-sm"
                style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
              >
                <option value="national">National</option>
                <option value="international">International</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Public Editorial Correction Notice (optional)..."
              value={editingArticle.correction_note || ""}
              onChange={(e) =>
                setEditingArticle({ ...editingArticle, correction_note: e.target.value })
              }
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
            />
            {editRevisions.length > 0 && (
              <div className="rounded-lg border p-3 text-xs space-y-1" style={{ borderColor: "var(--border-color)" }}>
                <p className="font-bold">Revision History</p>
                {editRevisions.map((r) => (
                  <p key={r.id} style={{ color: "var(--text-muted)" }}>
                    {r.editor_name} · {r.created_at} {r.correction_note ? `— "${r.correction_note}"` : ""}
                  </p>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingArticle(null)}
                className="rounded-lg border px-4 py-2 text-xs font-semibold"
                style={{ borderColor: "var(--border-color)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await updateArticle(editingArticle.id, {
                    title: editingArticle.title,
                    summary: editingArticle.summary,
                    slug: editingArticle.slug,
                    primary_section: editingArticle.primary_section,
                    correction_note: editingArticle.correction_note,
                  });
                  setEditingArticle(null);
                }}
                className="rounded-lg px-4 py-2 text-xs font-semibold"
                style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-contrast)" }}
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* API Configuration Tab */}
      {tab === "api" && (
        <div className="space-y-6">
          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4"
            style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
          >
            <div>
              <h2 className="font-bold">Publishing Policy Mode</h2>
              <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
                Choose whether API-ingested stories publish automatically or enter editorial review first.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/admin/providers", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ publishing_mode: "auto" }),
                  });
                  await loadOverview();
                }}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: "var(--border-color)",
                  backgroundColor: overview.publishingMode === "auto" ? "var(--accent-primary)" : "transparent",
                  color: overview.publishingMode === "auto" ? "var(--accent-contrast)" : "var(--text-primary)",
                }}
              >
                Auto-Publish Eligible
              </button>
              <button
                type="button"
                onClick={async () => {
                  await fetch("/api/admin/providers", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ publishing_mode: "review" }),
                  });
                  await loadOverview();
                }}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: "var(--border-color)",
                  backgroundColor: overview.publishingMode === "review" ? "var(--accent-primary)" : "transparent",
                  color: overview.publishingMode === "review" ? "var(--accent-contrast)" : "var(--text-primary)",
                }}
              >
                Require Editorial Review
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {providers.map((p) => (
              <div
                key={p.slug}
                className="rounded-xl border p-5 space-y-3"
                style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-elevated)" }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4" style={{ color: "var(--accent-primary)" }} />
                    <h3 className="font-bold">{p.name}</h3>
                  </div>
                  <span className="text-xs font-semibold" style={{ color: p.is_enabled ? "#10b981" : "var(--text-muted)" }}>
                    {p.is_enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>

                <div className="text-xs space-y-1" style={{ color: "var(--text-muted)" }}>
                  <p>Base URL: {p.base_url || "(Not set)"}</p>
                  <p>Stored API Key: {p.has_api_key ? p.masked_api_key : "Not configured"}</p>
                  <p>Last Sync: {p.last_sync_at || "Never"} ({p.last_status || "idle"})</p>
                  {p.last_error && <p className="text-rose-500">Error: {p.last_error}</p>}
                </div>

                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="Enter new API key to update..."
                    value={apiKeysInput[p.slug] || ""}
                    onChange={(e) =>
                      setApiKeysInput((prev) => ({ ...prev, [p.slug]: e.target.value }))
                    }
                    className="flex-1 rounded-lg border px-3 py-1.5 text-xs"
                    style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-primary)" }}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      saveProvider(p.slug, {
                        api_key: apiKeysInput[p.slug],
                        is_enabled: true,
                      })
                    }
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold"
                    style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-contrast)" }}
                  >
                    Save Key
                  </button>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => saveProvider(p.slug, { is_enabled: !p.is_enabled })}
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                    style={{ borderColor: "var(--border-color)" }}
                  >
                    {p.is_enabled ? "Disable" : "Enable"}
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerSync(p.slug)}
                    className="rounded-lg border px-3 py-1.5 text-xs font-medium"
                    style={{ borderColor: "var(--border-color)" }}
                  >
                    Test &amp; Sync
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sitemaps & SEO Tab */}
      {tab === "sitemaps" && (
        <div className="space-y-6">
          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5"
            style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-surface)" }}
          >
            <div>
              <h2 className="font-bold">Automatic XML &amp; Google News Sitemaps</h2>
              <p className="text-xs mt-1" style={{ color: "var(--text-secondary)" }}>
                Sitemaps update automatically whenever articles are published, edited, or unpublished.
              </p>
            </div>
            <button
              type="button"
              onClick={regenerateSitemaps}
              className="rounded-lg px-4 py-2 text-xs font-semibold"
              style={{ backgroundColor: "var(--accent-primary)", color: "var(--accent-contrast)" }}
            >
              Regenerate &amp; Validate Now
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { name: "Main Sitemap Index", url: "/sitemap.xml" },
              { name: "Google News Sitemap (48h)", url: "/news-sitemap.xml" },
              { name: "National Sitemap", url: "/sitemaps/national.xml" },
              { name: "International Sitemap", url: "/sitemaps/international.xml" },
              { name: "Articles Sitemap Page 1", url: "/sitemaps/articles-1" },
              { name: "RSS Feed", url: "/rss.xml" },
            ].map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border p-4 text-sm font-medium hover:underline"
                style={{ borderColor: "var(--border-color)", backgroundColor: "var(--bg-elevated)" }}
              >
                {s.name} → <span className="text-xs" style={{ color: "var(--accent-primary)" }}>{s.url}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {tab === "logs" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border p-5" style={{ borderColor: "var(--border-color)" }}>
            <h2 className="font-bold mb-3">Recent API Sync Logs</h2>
            <div className="space-y-2 text-xs">
              {overview.syncLogs.map((log) => (
                <div key={log.id} className="border-b pb-2" style={{ borderColor: "var(--border-color)" }}>
                  <p className="font-semibold">
                    {log.provider_slug} — {log.status.toUpperCase()} ({log.duration_ms}ms)
                  </p>
                  <p style={{ color: "var(--text-muted)" }}>
                    Fetched: {log.records_fetched} · Stored: {log.records_stored} · Dupes: {log.duplicates_skipped}
                  </p>
                  {log.error_message && <p className="text-rose-500">{log.error_message}</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border p-5" style={{ borderColor: "var(--border-color)" }}>
            <h2 className="font-bold mb-3">Admin Audit Logs</h2>
            <div className="space-y-2 text-xs">
              {overview.auditLogs.map((log) => (
                <div key={log.id} className="border-b pb-2" style={{ borderColor: "var(--border-color)" }}>
                  <p className="font-semibold">{log.action}</p>
                  <p style={{ color: "var(--text-muted)" }}>
                    {log.admin_email} · {log.entity_type} {log.entity_id} · {log.created_at}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
