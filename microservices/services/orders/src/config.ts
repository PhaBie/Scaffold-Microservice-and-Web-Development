import { resolve } from "node:path";

export interface OrdersConfig {
  port: number;
  databasePath: string;
  serviceName: "orders";
}

const DEFAULT_ORDERS_PORT = 3102;
const DEFAULT_ORDERS_DB_PATH = resolve(import.meta.dir, "../data/orders.sqlite");

/**
 * Resolve runtime configuration for the Order service.
 */
export function getOrdersConfig(
  env: Record<string, string | undefined> = Bun.env,
): OrdersConfig {
  const rawPort = env.ORDERS_PORT ?? env.PORT;
  const parsedPort = rawPort ? Number(rawPort) : DEFAULT_ORDERS_PORT;
  const port =
    Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : DEFAULT_ORDERS_PORT;

  const databasePath = env.ORDERS_DATABASE_PATH ?? env.DATABASE_PATH ?? DEFAULT_ORDERS_DB_PATH;

  return {
    port,
    databasePath,
    serviceName: "orders",
  };
}

