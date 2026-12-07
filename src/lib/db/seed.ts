import type { DatabaseSync } from "node:sqlite";
import { getEnvNewsApiConfig } from "../config";
import { encryptSecret, hashPassword } from "../crypto";

const DEFAULT_CATEGORIES = [
  { name: "Politics", slug: "politics", section: "both", order: 1, desc: "Government, elections, policy, and legislative updates." },
  { name: "Business", slug: "business", section: "both", order: 2, desc: "Markets, corporate developments, startups, and industry." },
  { name: "Economy", slug: "economy", section: "both", order: 3, desc: "Macroeconomics, trade, central banks, and fiscal policy." },
  { name: "Technology", slug: "technology", section: "both", order: 4, desc: "AI, software, hardware, cybersecurity, and digital innovation." },
  { name: "Science", slug: "science", section: "both", order: 5, desc: "Space, research, physics, medicine, and discoveries." },
  { name: "Education", slug: "education", section: "both", order: 6, desc: "Universities, exams, policy, and academic developments." },
  { name: "Sports", slug: "sports", section: "both", order: 7, desc: "Cricket, football, athletics, and global tournaments." },
  { name: "Environment", slug: "environment", section: "both", order: 8, desc: "Climate, energy transition, conservation, and sustainability." },
  { name: "Entertainment", slug: "entertainment", section: "both", order: 9, desc: "Cinema, arts, culture, and media." },
  { name: "Health", slug: "health", section: "both", order: 10, desc: "Public health, medical research, and healthcare systems." },
  { name: "World Affairs", slug: "world-affairs", section: "international", order: 11, desc: "Diplomacy, international treaties, and geopolitical developments." },
] as const;

const DEFAULT_PROVIDERS = [
  { name: "FreeNewsApi.io", slug: "freenewsapi", baseUrl: "https://api.freenewsapi.io" },
  { name: "SerpApi (Google News)", slug: "serpapi", baseUrl: "https://serpapi.com" },
  { name: "GNews", slug: "gnews", baseUrl: "https://gnews.io/api/v4" },
  { name: "NewsData.io", slug: "newsdata", baseUrl: "https://newsdata.io/api/1" },
  { name: "NewsAPI.org", slug: "newsapi", baseUrl: "https://newsapi.org/v2" },
  { name: "MediaStack", slug: "mediastack", baseUrl: "http://api.mediastack.com/v1" },
  { name: "Custom JSON / RSS", slug: "custom", baseUrl: "" },
] as const;

export function seedDatabase(db: DatabaseSync): void {
  const catStmt = db.prepare(`
    INSERT OR IGNORE INTO news_categories (name, slug, primary_section, description, display_order)
    VALUES (?, ?, ?, ?, ?)
  `);
  for (const cat of DEFAULT_CATEGORIES) {
    catStmt.run(cat.name, cat.slug, cat.section, cat.desc, cat.order);
  }

  const envCfg = getEnvNewsApiConfig();
  const provStmt = db.prepare(`
    INSERT OR IGNORE INTO news_providers (name, slug, base_url, api_key_encrypted, is_enabled, sync_interval_min)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  for (const p of DEFAULT_PROVIDERS) {
    const isEnvSelected = p.slug === envCfg.provider && Boolean(envCfg.apiKey);
    provStmt.run(
      p.name,
      p.slug,
      isEnvSelected && envCfg.baseUrl ? envCfg.baseUrl : p.baseUrl,
      isEnvSelected ? encryptSecret(envCfg.apiKey) : "",
      isEnvSelected ? 1 : 0,
      envCfg.syncIntervalMin
    );
  }

  const adminCountRow = db
    .prepare("SELECT COUNT(*) as count FROM admin_users")
    .get() as { count: number };

  if (adminCountRow.count === 0) {
    const email = process.env.ADMIN_EMAIL || "admin@webguruji.online";
    const password = process.env.ADMIN_PASSWORD || "ChangeMeNow!123";
    const name = process.env.ADMIN_NAME || "HarshGuruJi Editorial Admin";
    db.prepare(`
      INSERT INTO admin_users (email, name, password_hash, role, is_active)
      VALUES (?, ?, ?, 'super_admin', 1)
    `).run(email.toLowerCase(), name, hashPassword(password));
  }

  const settingsStmt = db.prepare(`
    INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)
  `);
  settingsStmt.run("publishing_mode", envCfg.publishingMode);
  settingsStmt.run("sync_interval_min", String(envCfg.syncIntervalMin));
  settingsStmt.run("max_articles_per_sync", String(envCfg.maxArticles));
  settingsStmt.run("default_language", envCfg.language);
  settingsStmt.run("site_tagline", "Your World. Your News. Your Knowledge.");

  db.prepare(`
    INSERT OR IGNORE INTO sitemap_cache_meta (key, version) VALUES ('global', 1)
  `).run();
}
