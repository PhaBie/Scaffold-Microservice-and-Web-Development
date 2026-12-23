import { createOrdersApp } from "./app";
import { getOrdersConfig } from "./config";

const config = getOrdersConfig();
export const app = createOrdersApp();

if (import.meta.main) {
  app.listen(config.port);
  console.log(`Order service listening at http://localhost:${config.port}`);
}

export default app;

