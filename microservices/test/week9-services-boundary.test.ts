import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { getCatalogConfig } from "../services/catalog/src/config";
import { createCatalogApp } from "../services/catalog/src/app";
import { createCatalogDatabase } from "../services/catalog/src/db/client";
import { getOrdersConfig } from "../services/orders/src/config";
import { createOrdersApp } from "../services/orders/src/app";
import { createOrdersDatabase } from "../services/orders/src/db/client";

describe("Week 9 service boundary & health", () => {
  it("configures separate ports and SQLite paths for Catalog and Order services", () => {
    const catalogConfig = getCatalogConfig({});
    const ordersConfig = getOrdersConfig({});

    expect(catalogConfig.port).toBe(3101);
    expect(ordersConfig.port).toBe(3102);
    expect(catalogConfig.databasePath).toEndWith("services/catalog/data/catalog.sqlite");
    expect(ordersConfig.databasePath).toEndWith("services/orders/data/orders.sqlite");
    expect(catalogConfig.databasePath).not.toBe(ordersConfig.databasePath);
  });

  it("responds 200 on /health for Catalog and Order services after SELECT 1 probe, and 503 if DB is closed", async () => {
    const catalogDb = createCatalogDatabase(":memory:");
    const ordersDb = createOrdersDatabase(":memory:");
    const catalogApp = createCatalogApp(catalogDb.sqlite);
    const ordersApp = createOrdersApp(ordersDb.sqlite);

    const catalogRes = await catalogApp.handle(new Request("http://localhost:3101/health"));
    const ordersRes = await ordersApp.handle(new Request("http://localhost:3102/health"));

    expect(catalogRes.status).toBe(200);
    expect(await catalogRes.json()).toEqual({
      status: "ok",
      service: "catalog",
      database: "catalog.sqlite",
    });

    expect(ordersRes.status).toBe(200);
    expect(await ordersRes.json()).toEqual({
      status: "ok",
      service: "orders",
      database: "orders.sqlite",
    });

    catalogDb.sqlite.close();
    ordersDb.sqlite.close();

    const catalogDownRes = await catalogApp.handle(new Request("http://localhost:3101/health"));
    const ordersDownRes = await ordersApp.handle(new Request("http://localhost:3102/health"));

    expect(catalogDownRes.status).toBe(503);
    expect(await catalogDownRes.json()).toEqual({
      status: "error",
      service: "catalog",
      database: "catalog.sqlite",
    });

    expect(ordersDownRes.status).toBe(503);
    expect(await ordersDownRes.json()).toEqual({
      status: "error",
      service: "orders",
      database: "orders.sqlite",
    });
  });

  it("creates isolated SQLite clients for each service", () => {
    const catalogDb = createCatalogDatabase(":memory:");
    const ordersDb = createOrdersDatabase(":memory:");

    try {
      expect(catalogDb.db).toBeDefined();
      expect(ordersDb.db).toBeDefined();
      expect(catalogDb.sqlite).not.toBe(ordersDb.sqlite);
    } finally {
      catalogDb.sqlite.close();
      ordersDb.sqlite.close();
    }
  });

  it("does not import schema or client across service boundaries", () => {
    const root = resolve(import.meta.dir, "..");
    const catalogFiles = [
      "services/catalog/src/index.ts",
      "services/catalog/src/config.ts",
      "services/catalog/src/app.ts",
      "services/catalog/src/db/client.ts",
      "services/catalog/src/db/schema.ts",
    ];
    const ordersFiles = [
      "services/orders/src/index.ts",
      "services/orders/src/config.ts",
      "services/orders/src/app.ts",
      "services/orders/src/db/client.ts",
      "services/orders/src/db/schema.ts",
    ];

    for (const file of catalogFiles) {
      const content = readFileSync(resolve(root, file), "utf8");
      expect(content).not.toContain("services/orders");
      expect(content).not.toContain("orders.sqlite");
    }

    for (const file of ordersFiles) {
      const content = readFileSync(resolve(root, file), "utf8");
      expect(content).not.toContain("services/catalog");
      expect(content).not.toContain("catalog.sqlite");
    }
  });
});

