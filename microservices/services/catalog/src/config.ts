import { resolve } from "node:path";

export interface CatalogConfig {
  port: number;
  databasePath: string;
  serviceName: "catalog";
}

const DEFAULT_CATALOG_PORT = 3101;
const DEFAULT_CATALOG_DB_PATH = resolve(import.meta.dir, "../data/catalog.sqlite");

/**
 * Resolve runtime configuration for the Catalog service.
 */
export function getCatalogConfig(
  env: Record<string, string | undefined> = Bun.env,
): CatalogConfig {
  const rawPort = env.CATALOG_PORT ?? env.PORT;
  const parsedPort = rawPort ? Number(rawPort) : DEFAULT_CATALOG_PORT;
  const port =
    Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : DEFAULT_CATALOG_PORT;

  const databasePath = env.CATALOG_DATABASE_PATH ?? env.DATABASE_PATH ?? DEFAULT_CATALOG_DB_PATH;

  return {
    port,
    databasePath,
    serviceName: "catalog",
  };
}

