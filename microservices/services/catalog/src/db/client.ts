import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { getCatalogConfig } from "../config";
import * as schema from "./schema";

/**
 * Create an isolated SQLite + Drizzle client owned by the Catalog service.
 */
export function createCatalogDatabase(
  databasePath: string = getCatalogConfig().databasePath,
) {
  if (databasePath !== ":memory:") {
    mkdirSync(dirname(resolve(databasePath)), { recursive: true });
  }

  const sqlite = new Database(databasePath);
  sqlite.exec("PRAGMA foreign_keys = ON;");

  const db = drizzle(sqlite, { schema });
  return { sqlite, db };
}

/**
 * Probe the Catalog SQLite connection using SELECT 1 AS ready.
 */
export function probeCatalogDatabase(sqlite: Database): boolean {
  try {
    const probe = sqlite.query("SELECT 1 AS ready").get() as { ready?: unknown } | null;
    return probe?.ready === 1;
  } catch {
    return false;
  }
}
