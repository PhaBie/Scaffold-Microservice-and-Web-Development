import { createCatalogApp } from "./app";
import { getCatalogConfig } from "./config";

const config = getCatalogConfig();
export const app = createCatalogApp();

if (import.meta.main) {
  app.listen(config.port);
  console.log(`Catalog service listening at http://localhost:${config.port}`);
}

export default app;

