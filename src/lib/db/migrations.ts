import type { DatabaseSync } from "node:sqlite";

export function runMigrations(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS news_providers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      base_url TEXT NOT NULL DEFAULT '',
      api_key_encrypted TEXT NOT NULL DEFAULT '',
      is_enabled INTEGER NOT NULL DEFAULT 0,
      sync_interval_min INTEGER NOT NULL DEFAULT 15,
      rate_limit_per_hour INTEGER NOT NULL DEFAULT 100,
      config_json TEXT NOT NULL DEFAULT '{}',
      last_sync_at TEXT,
      last_status TEXT,
      last_error TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS news_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      primary_section TEXT NOT NULL DEFAULT 'both' CHECK(primary_section IN ('national', 'international', 'both')),
      description TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS news_sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      domain TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'en',
      reliability_tier TEXT NOT NULL DEFAULT 'standard',
      license_type TEXT NOT NULL DEFAULT 'summary_attribution',
      is_enabled INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS news_articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider_id INTEGER REFERENCES news_providers(id) ON DELETE SET NULL,
      provider_article_id TEXT NOT NULL DEFAULT '',
      source_id INTEGER REFERENCES news_sources(id) ON DELETE SET NULL,
      source_name TEXT NOT NULL,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      summary TEXT NOT NULL,
      content TEXT NOT NULL DEFAULT '',
      content_license TEXT NOT NULL DEFAULT 'summary_only',
      allow_full_text INTEGER NOT NULL DEFAULT 0,
      original_url TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      image_credit TEXT NOT NULL DEFAULT '',
      image_alt TEXT NOT NULL DEFAULT '',
      author TEXT NOT NULL DEFAULT '',
      primary_section TEXT NOT NULL CHECK(primary_section IN ('national', 'international')),
      category_id INTEGER REFERENCES news_categories(id) ON DELETE SET NULL,
      country TEXT NOT NULL DEFAULT '',
      region TEXT NOT NULL DEFAULT '',
      state_name TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'en',
      published_at TEXT NOT NULL,
      modified_at TEXT NOT NULL,
      fetched_at TEXT NOT NULL DEFAULT (datetime('now')),
      status TEXT NOT NULL DEFAULT 'published' CHECK(status IN (
        'fetched', 'validating', 'pending_review', 'approved',
        'published', 'rejected', 'unpublished', 'archived'
      )),
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_breaking INTEGER NOT NULL DEFAULT 0,
      breaking_verified_by TEXT NOT NULL DEFAULT '',
      view_count INTEGER NOT NULL DEFAULT 0,
      canonical_url TEXT NOT NULL,
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      is_indexable INTEGER NOT NULL DEFAULT 1,
      verification_notes TEXT NOT NULL DEFAULT '',
      correction_note TEXT NOT NULL DEFAULT '',
      reviewed_by INTEGER,
      approved_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_articles_status_section_pub
      ON news_articles(status, primary_section, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_status_pub
      ON news_articles(status, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_category
      ON news_articles(category_id, status, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_original_url
      ON news_articles(original_url);
    CREATE INDEX IF NOT EXISTS idx_articles_provider_eid
      ON news_articles(provider_id, provider_article_id);
    CREATE INDEX IF NOT EXISTS idx_articles_breaking
      ON news_articles(status, is_breaking, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_featured
      ON news_articles(status, is_featured, published_at DESC);
    CREATE INDEX IF NOT EXISTS idx_articles_country
      ON news_articles(country, region, status);

    CREATE VIRTUAL TABLE IF NOT EXISTS news_articles_fts USING fts5(
      title,
      summary,
      source_name,
      author,
      country,
      region,
      content='news_articles',
      content_rowid='id'
    );

    CREATE TRIGGER IF NOT EXISTS trg_articles_ai AFTER INSERT ON news_articles BEGIN
      INSERT INTO news_articles_fts(rowid, title, summary, source_name, author, country, region)
      VALUES (new.id, new.title, new.summary, new.source_name, new.author, new.country, new.region);
    END;

    CREATE TRIGGER IF NOT EXISTS trg_articles_ad AFTER DELETE ON news_articles BEGIN
      INSERT INTO news_articles_fts(news_articles_fts, rowid, title, summary, source_name, author, country, region)
      VALUES ('delete', old.id, old.title, old.summary, old.source_name, old.author, old.country, old.region);
    END;

    CREATE TRIGGER IF NOT EXISTS trg_articles_au AFTER UPDATE ON news_articles BEGIN
      INSERT INTO news_articles_fts(news_articles_fts, rowid, title, summary, source_name, author, country, region)
      VALUES ('delete', old.id, old.title, old.summary, old.source_name, old.author, old.country, old.region);
      INSERT INTO news_articles_fts(rowid, title, summary, source_name, author, country, region)
      VALUES (new.id, new.title, new.summary, new.source_name, new.author, new.country, new.region);
    END;

    CREATE TABLE IF NOT EXISTS article_revisions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      article_id INTEGER NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
      editor_id INTEGER,
      editor_name TEXT NOT NULL DEFAULT 'System',
      changes_json TEXT NOT NULL,
      correction_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS article_redirects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      old_slug TEXT NOT NULL UNIQUE,
      new_slug TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS news_api_sync_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider_id INTEGER REFERENCES news_providers(id) ON DELETE SET NULL,
      provider_slug TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('success', 'partial', 'failed', 'skipped')),
      records_fetched INTEGER NOT NULL DEFAULT 0,
      records_stored INTEGER NOT NULL DEFAULT 0,
      duplicates_skipped INTEGER NOT NULL DEFAULT 0,
      error_message TEXT NOT NULL DEFAULT '',
      duration_ms INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sitemap_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sitemap_type TEXT NOT NULL,
      url_count INTEGER NOT NULL DEFAULT 0,
      is_valid_xml INTEGER NOT NULL DEFAULT 1,
      error_message TEXT NOT NULL DEFAULT '',
      generated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sitemap_cache_meta (
      key TEXT PRIMARY KEY,
      last_invalidated_at TEXT NOT NULL DEFAULT (datetime('now')),
      version INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'super_admin' CHECK(role IN (
        'super_admin', 'editor_in_chief', 'national_editor',
        'international_editor', 'news_reviewer', 'seo_manager', 'analyst'
      )),
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_id INTEGER REFERENCES admin_users(id) ON DELETE SET NULL,
      admin_email TEXT NOT NULL DEFAULT '',
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL DEFAULT '',
      entity_id TEXT NOT NULL DEFAULT '',
      details_json TEXT NOT NULL DEFAULT '{}',
      ip_address TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS analytics_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      article_id INTEGER REFERENCES news_articles(id) ON DELETE CASCADE,
      section TEXT NOT NULL DEFAULT '',
      category_slug TEXT NOT NULL DEFAULT '',
      referrer TEXT NOT NULL DEFAULT '',
      device_type TEXT NOT NULL DEFAULT 'desktop',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_analytics_article ON analytics_events(article_id, event_type);

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}
