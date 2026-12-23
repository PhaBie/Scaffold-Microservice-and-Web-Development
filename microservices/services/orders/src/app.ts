import type { Database } from "bun:sqlite";
import { Elysia, t } from "elysia";
import { createOrdersDatabase, probeOrdersDatabase } from "./db/client";

const HealthOkSchema = t.Object({
  status: t.Literal("ok"),
  service: t.Literal("orders"),
  database: t.Literal("orders.sqlite"),
});

const HealthErrorSchema = t.Object({
  status: t.Literal("error"),
  service: t.Literal("orders"),
  database: t.Literal("orders.sqlite"),
});

/**
 * Create the Order service Elysia application.
 */
export function createOrdersApp(sqlite?: Database) {
  const activeSqlite = sqlite ?? createOrdersDatabase().sqlite;

  return new Elysia().get(
    "/health",
    ({ set }) => {
      if (!probeOrdersDatabase(activeSqlite)) {
        set.status = 503;
        return {
          status: "error" as const,
          service: "orders" as const,
          database: "orders.sqlite" as const,
        };
      }

      return {
        status: "ok" as const,
        service: "orders" as const,
        database: "orders.sqlite" as const,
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
