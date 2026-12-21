import { Database } from "bun:sqlite";
import { beforeEach, describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sqlite";
import * as schema from "../src/db/schema";
import {
  cancelOrder,
  createOrder,
  getOrderForActor,
  type CreateOrderInput,
  type OrderDbLike,
  OrderError,
} from "../src/orders";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(`
    CREATE TABLE products (
      id TEXT PRIMARY KEY,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE orders (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL,
      product_name_snapshot TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity INTEGER NOT NULL
    );
  `);

  const db = drizzle(sqlite, { schema });
  return { db, sqlite };
}

function asOrderDb(db: ReturnType<typeof createTestDb>["db"]): OrderDbLike {
  return db as unknown as OrderDbLike;
}

describe("orders service rules", () => {
  let db: ReturnType<typeof createTestDb>["db"];
  let sqlite: Database;

  beforeEach(() => {
    ({ db, sqlite } = createTestDb());
    db.insert(schema.products)
      .values({
        id: "pen-01",
        sku: "SKU-PEN-01",
        name: "Gel Pen",
        priceCents: 12900,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      })
      .run();
  });

  test("creates order with snapshot price and ignores spoofed client fields", async () => {
    const before = Date.now();
    const spoofedPayload: CreateOrderInput & Record<string, unknown> = {
      productId: "pen-01",
      quantity: 2,
      priceCents: 1,
      ownerId: "user-evil",
      productNameSnapshot: "Spoofed",
    };

    const result = await createOrder(asOrderDb(db), "user-a", spoofedPayload);

    expect(result.order.status).toBe("pending");
    expect(result.order.ownerId).toBe("user-a");
    expect(typeof result.order.createdAt).toBe("number");
    expect(result.order.createdAt).toBeGreaterThanOrEqual(before);
    expect(result.item.productNameSnapshot).toBe("Gel Pen");
    expect(result.item.unitPriceCents).toBe(12900);
    expect(result.totalCents).toBe(25800);
  });

  test("accepts boundary quantities 1 and 5", async () => {
    const r1 = await createOrder(asOrderDb(db), "user-a", {
      productId: "pen-01",
      quantity: 1,
    });
    const r5 = await createOrder(asOrderDb(db), "user-a", {
      productId: "pen-01",
      quantity: 5,
    });

    expect(r1.totalCents).toBe(12900);
    expect(r5.totalCents).toBe(64500);
  });

  test("rejects 0, -1, 6, and 1.5 without writing orders", async () => {
    for (const quantity of [0, -1, 6, 1.5]) {
      await expect(
        createOrder(asOrderDb(db), "user-a", { productId: "pen-01", quantity }),
      ).rejects.toBeInstanceOf(OrderError);
    }

    const orderCount = sqlite
      .query("SELECT COUNT(*) as count FROM orders")
      .get() as { count: number };
    expect(orderCount.count).toBe(0);
  });

  test("rejects missing product without creating order", async () => {
    await expect(
      createOrder(asOrderDb(db), "user-a", {
        productId: "not-found-01",
        quantity: 1,
      }),
    ).rejects.toMatchObject({ code: "PRODUCT_NOT_FOUND" });

    const orderCount = sqlite
      .query("SELECT COUNT(*) as count FROM orders")
      .get() as { count: number };
    expect(orderCount.count).toBe(0);
  });

  test("preserves snapshot after product price and name change", async () => {
    const created = await createOrder(asOrderDb(db), "user-a", {
      productId: "pen-01",
      quantity: 2,
    });

    db.update(schema.products)
      .set({ name: "Gel Pen Pro", priceCents: 14900 })
      .where(eq(schema.products.id, "pen-01"))
      .run();

    const loaded = await getOrderForActor(asOrderDb(db), "user-a", created.order.id);
    expect(loaded.items?.[0]?.productNameSnapshot).toBe("Gel Pen");
    expect(loaded.items?.[0]?.unitPriceCents).toBe(12900);
  });

  test("rolls back order when order_items insert fails", async () => {
    await expect(
      createOrder(
        asOrderDb(db),
        "user-a",
        { productId: "pen-01", quantity: 2 },
        { failInsertOrderItem: true },
      ),
    ).rejects.toThrow("Simulated order_items insert failure");

    const orderCount = sqlite
      .query("SELECT COUNT(*) as count FROM orders")
      .get() as { count: number };
    const itemCount = sqlite
      .query("SELECT COUNT(*) as count FROM order_items")
      .get() as { count: number };

    expect(orderCount.count).toBe(0);
    expect(itemCount.count).toBe(0);
  });

  test("blocks non-owner from reading or cancelling and preserves status", async () => {
    const created = await createOrder(asOrderDb(db), "user-a", {
      productId: "pen-01",
      quantity: 1,
    });

    await expect(
      getOrderForActor(asOrderDb(db), "user-b", created.order.id),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    await expect(
      cancelOrder(asOrderDb(db), "user-b", created.order.id),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const stillPending = await getOrderForActor(
      asOrderDb(db),
      "user-a",
      created.order.id,
    );
    expect(stillPending.status).toBe("pending");
  });

  test("owner can cancel pending order, but cannot cancel confirmed or cancelled", async () => {
    const pendingOrder = await createOrder(asOrderDb(db), "user-a", {
      productId: "pen-01",
      quantity: 1,
    });

    const cancelled = await cancelOrder(
      asOrderDb(db),
      "user-a",
      pendingOrder.order.id,
    );
    expect(cancelled.status).toBe("cancelled");

    await expect(
      cancelOrder(asOrderDb(db), "user-a", pendingOrder.order.id),
    ).rejects.toMatchObject({ code: "INVALID_STATUS_TRANSITION" });

    db.insert(schema.orders)
      .values({
        id: "ord-confirmed",
        ownerId: "user-a",
        status: "confirmed",
        createdAt: Date.parse("2026-01-01T00:00:00.000Z"),
      })
      .run();

    await expect(
      cancelOrder(asOrderDb(db), "user-a", "ord-confirmed"),
    ).rejects.toMatchObject({ code: "INVALID_STATUS_TRANSITION" });
  });
});