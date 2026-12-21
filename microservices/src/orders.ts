import { and, eq } from "drizzle-orm";
import { orderItems, orders, products } from "./db/schema";

export type OrderStatus = "pending" | "confirmed" | "cancelled";

export interface CreateOrderInput {
  productId: unknown;
  quantity: unknown;
}

export interface OrderItemRecord {
  id: string;
  orderId: string;
  productId: string;
  productNameSnapshot: string;
  unitPriceCents: number;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  ownerId: string;
  status: string;
  createdAt: number;
  items?: OrderItemRecord[];
}

export class OrderError extends Error {
  readonly code:
    | "INVALID_ACTOR"
    | "INVALID_INPUT"
    | "PRODUCT_NOT_FOUND"
    | "ORDER_NOT_FOUND"
    | "FORBIDDEN"
    | "INVALID_STATUS_TRANSITION";

  constructor(code: OrderError["code"], message: string) {
    super(message);
    this.name = "OrderError";
    this.code = code;
  }
}

export interface OrderServiceDeps {
  createId?: () => string;
  now?: () => number | Date;
  failInsertOrderItem?: boolean;
}

type QueryWithAll = {
  all?: () => unknown[];
};

type SelectBuilder = {
  from: (table: unknown) => {
    where: (condition: unknown) => QueryWithAll;
  };
};

type InsertBuilder = {
  values: (value: unknown) => {
    run?: () => unknown;
  };
};

type UpdateBuilder = {
  set: (value: unknown) => {
    where: (condition: unknown) => {
      run?: () => unknown;
    };
  };
};

export interface OrderTxLike {
  select: (fields?: Record<string, unknown>) => SelectBuilder;
  insert: (table: unknown) => InsertBuilder;
  update: (table: unknown) => UpdateBuilder;
}

export interface OrderDbLike extends OrderTxLike {
  transaction: <T>(fn: (tx: OrderTxLike) => T | Promise<T>) => Promise<T> | T;
}

function resolveNowMs(now?: () => number | Date): number {
  if (!now) return Date.now();
  const value = now();
  return value instanceof Date ? value.getTime() : value;
}

function readRows<T>(queryBuilder: QueryWithAll | T[]): T[] {
  const rows =
    typeof (queryBuilder as QueryWithAll)?.all === "function"
      ? (queryBuilder as QueryWithAll).all?.()
      : queryBuilder;
  return Array.isArray(rows) ? (rows as T[]) : [];
}

function validateCreateInput(
  actorId: string,
  input: CreateOrderInput,
): { productId: string; quantity: number } {
  if (typeof actorId !== "string" || actorId.trim().length === 0) {
    throw new OrderError("INVALID_ACTOR", "Authenticated actor is required");
  }

  if (!input || typeof input !== "object") {
    throw new OrderError("INVALID_INPUT", "Request body is required");
  }

  if (typeof input.productId !== "string" || input.productId.trim().length === 0) {
    throw new OrderError("INVALID_INPUT", "productId is required");
  }

  if (
    typeof input.quantity !== "number" ||
    !Number.isInteger(input.quantity) ||
    input.quantity < 1 ||
    input.quantity > 5
  ) {
    throw new OrderError(
      "INVALID_INPUT",
      "quantity must be an integer between 1 and 5",
    );
  }

  return {
    productId: input.productId.trim(),
    quantity: input.quantity,
  };
}

export async function createOrder(
  db: OrderDbLike,
  actorId: string,
  input: CreateOrderInput,
  deps: OrderServiceDeps = {},
): Promise<{
  order: OrderRecord;
  item: OrderItemRecord;
  totalCents: number;
}> {
  const { productId, quantity } = validateCreateInput(actorId, input);
  const createId = deps.createId ?? (() => crypto.randomUUID());
  const createdAt = resolveNowMs(deps.now);

  return await Promise.resolve(
    db.transaction((tx: OrderTxLike) => {
      const productRows = readRows<{
        id: string;
        name: string;
        priceCents: number;
      }>(
        tx
          .select({
            id: products.id,
            name: products.name,
            priceCents: products.priceCents,
          })
          .from(products)
          .where(eq(products.id, productId)),
      );

      const product = productRows[0];
      if (!product) {
        throw new OrderError("PRODUCT_NOT_FOUND", `Product not found: ${productId}`);
      }

      const orderId = createId();
      const orderItemId = createId();

      const orderRow: OrderRecord = {
        id: orderId,
        ownerId: actorId,
        status: "pending",
        createdAt,
      };

      const insertOrderResult = tx.insert(orders).values(orderRow);
      if (typeof insertOrderResult?.run === "function") {
        insertOrderResult.run();
      }

      if (deps.failInsertOrderItem) {
        throw new Error("Simulated order_items insert failure");
      }

      const itemRow: OrderItemRecord = {
        id: orderItemId,
        orderId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceCents,
        quantity,
      };

      const insertItemResult = tx.insert(orderItems).values(itemRow);
      if (typeof insertItemResult?.run === "function") {
        insertItemResult.run();
      }

      return {
        order: orderRow,
        item: itemRow,
        totalCents: product.priceCents * quantity,
      };
    }),
  );
}

export async function getOrderForActor(
  db: OrderDbLike,
  actorId: string,
  orderId: string,
): Promise<OrderRecord> {
  if (typeof actorId !== "string" || actorId.trim().length === 0) {
    throw new OrderError("INVALID_ACTOR", "Authenticated actor is required");
  }

  const orderRows = readRows<OrderRecord>(
    db.select().from(orders).where(eq(orders.id, orderId)),
  );
  const order = orderRows[0];
  if (!order) {
    throw new OrderError("ORDER_NOT_FOUND", `Order not found: ${orderId}`);
  }

  if (order.ownerId !== actorId) {
    throw new OrderError("FORBIDDEN", "Only the order owner can read this order");
  }

  const itemsRows = readRows<OrderItemRecord>(
    db.select().from(orderItems).where(eq(orderItems.orderId, orderId)),
  );

  return {
    ...order,
    items: itemsRows,
  };
}

export async function cancelOrder(
  db: OrderDbLike,
  actorId: string,
  orderId: string,
): Promise<OrderRecord> {
  if (typeof actorId !== "string" || actorId.trim().length === 0) {
    throw new OrderError("INVALID_ACTOR", "Authenticated actor is required");
  }

  return await Promise.resolve(
    db.transaction((tx: OrderTxLike) => {
      const orderRows = readRows<OrderRecord>(
        tx.select().from(orders).where(eq(orders.id, orderId)),
      );
      const order = orderRows[0];
      if (!order) {
        throw new OrderError("ORDER_NOT_FOUND", `Order not found: ${orderId}`);
      }

      if (order.ownerId !== actorId) {
        throw new OrderError(
          "FORBIDDEN",
          "Only the order owner can cancel this order",
        );
      }

      if (order.status !== "pending") {
        throw new OrderError(
          "INVALID_STATUS_TRANSITION",
          `Cannot cancel order with status: ${order.status}`,
        );
      }

      const updateResult = tx
        .update(orders)
        .set({ status: "cancelled" })
        .where(and(eq(orders.id, orderId), eq(orders.status, "pending")));

      if (typeof updateResult?.run === "function") {
        updateResult.run();
      }

      return {
        ...order,
        status: "cancelled",
      };
    }),
  );
}