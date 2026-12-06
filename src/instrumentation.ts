export async function register() {
  if (
    process.env.NEXT_RUNTIME === "nodejs" &&
    process.env.NODE_ENV === "production" &&
    process.env.DISABLE_BACKGROUND_SYNC !== "true"
  ) {
    const { getDb } = await import("./lib/db");
    const { runIngestionForProvider } = await import("./lib/ingestion/pipeline");

    const intervalMs =
      Math.max(5, Number(process.env.NEWS_API_SYNC_INTERVAL_MIN || "15")) *
      60 *
      1000;

    setInterval(async () => {
      try {
        const db = getDb();
        const enabled = db
          .prepare("SELECT slug FROM news_providers WHERE is_enabled = 1")
          .all() as Array<{ slug: string }>;
        for (const p of enabled) {
          await runIngestionForProvider(p.slug);
        }
      } catch {
        // Background sync errors are already logged in news_api_sync_logs
      }
    }, intervalMs);
  }
}
