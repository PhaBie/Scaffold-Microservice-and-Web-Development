import type { Database } from "bun:sqlite";
import { Elysia, t } from "elysia";
import { createCatalogDatabase, probeCatalogDatabase } from "./db/client";

const HealthOkSchema = t.Object({
  status: t.Literal("ok"),
  service: t.Literal("catalog"),
  database: t.Literal("catalog.sqlite"),
});

const HealthErrorSchema = t.Object({
  status: t.Literal("error"),
  service: t.Literal("catalog"),
  database: t.Literal("catalog.sqlite"),
});

/**
 * Create the Catalog service Elysia application.
 */
export function createCatalogApp(sqlite?: Database) {
  const activeSqlite = sqlite ?? createCatalogDatabase().sqlite;

  return new Elysia().get(
    "/health",
    ({ set }) => {
      if (!probeCatalogDatabase(activeSqlite)) {
        set.status = 503;
        return {
          status: "error" as const,
          service: "catalog" as const,
          database: "catalog.sqlite" as const,
        };
      }

      return {
        status: "ok" as const,
        service: "catalog" as const,
        database: "catalog.sqlite" as const,
      };
    },
    {
      response: {
        200: HealthOkSchema,
        503: HealthErrorSchema,
      },
    },
  );
}
