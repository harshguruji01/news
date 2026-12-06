import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { getDatabasePath } from "../config";
import { runMigrations } from "./migrations";
import { seedDatabase } from "./seed";

let dbInstance: DatabaseSync | null = null;
let initializedPath: string | null = null;

export function getDb(): DatabaseSync {
  const dbPath = getDatabasePath();
  if (dbInstance && initializedPath === dbPath) {
    return dbInstance;
  }

  if (dbPath !== ":memory:") {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  runMigrations(db);
  seedDatabase(db);

  dbInstance = db;
  initializedPath = dbPath;
  return db;
}

export function resetDbForTests(customPath = ":memory:"): DatabaseSync {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore close errors during test teardown
    }
  }
  process.env.DATABASE_PATH = customPath;
  dbInstance = null;
  initializedPath = null;
  return getDb();
}
