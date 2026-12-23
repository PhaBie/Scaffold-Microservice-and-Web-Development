# Week 9: Service boundary map

## Catalog Service
- หน้าที่และตาราง/fields: ดูแลข้อมูลสินค้าและราคาปัจจุบัน — ตาราง `products` (`id`, `sku`, `name`, `priceCents`, `createdAt`)
- Entry point: `microservices/services/catalog/src/index.ts`
- Config: `microservices/services/catalog/src/config.ts`
- Schema: `microservices/services/catalog/src/db/schema.ts`
- Migration folder: `microservices/services/catalog/drizzle/`
- SQLite path: `microservices/services/catalog/data/catalog.sqlite`
- Port และ health URL: `3101`, `http://localhost:3101/health`

## Order Service
- หน้าที่และตาราง/fields: ดูแลคำสั่งซื้อ สถานะ และราคา/ชื่อสินค้า ณ เวลาสั่งซื้อ — ตาราง `orders` (`id`, `ownerId`, `status`, `createdAt`), `order_items` (`id`, `orderId`, `productId`, `productNameSnapshot`, `unitPriceCents`, `quantity`)
- Entry point: `microservices/services/orders/src/index.ts`
- Config: `microservices/services/orders/src/config.ts`
- Schema: `microservices/services/orders/src/db/schema.ts`
- Migration folder: `microservices/services/orders/drizzle/`
- SQLite path: `microservices/services/orders/data/orders.sqlite`
- Port และ health URL: `3102`, `http://localhost:3102/health`

## Dependency ที่อนุญาตและที่ห้าม
- อนุญาต/แผน Week 10: Web เรียก API ของแต่ละ Service ตาม contract; การสื่อสารข้าม Service ผ่าน HTTP API เป็นแผนใน Week 10 (ยังไม่เชื่อมข้าม Service ใน Week 9)
- ห้าม: import `schema`, `db/client` หรือเปิดไฟล์ SQLite ของอีก Service โดยตรง รวมถึงห้าม join ตารางข้าม Service

## Trade-off
- ประโยชน์: แยกเจ้าของข้อมูล schema, migration และฐานข้อมูลชัดเจน แก้ไขหรือ deploy แยก Service ได้โดยไม่กระทบกัน; ต้นทุน: ต้องดูแลหลาย process/port, แยก migration และเตรียมการเรียกผ่าน HTTP ในสัปดาห์ถัดไป

## Acceptance cases (สำหรับตรวจใน Action ถัดไป)
| กรณีที่ตรวจ | ผลที่คาด | ผลจริง | สถานะ |
| --- | --- | --- | --- |
| ฐานข้อมูล | Catalog ใช้ `catalog.sqlite` และ Order ใช้ `orders.sqlite` แยกคนละไฟล์ | Catalog ใช้ `services/catalog/data/catalog.sqlite` (`products`) และ Order ใช้ `services/orders/data/orders.sqlite` (`orders`, `order_items`) แยกคนละไฟล์ | ผ่าน |
| Port | Catalog รันที่ `3101` และ Order รันที่ `3102` | Catalog รันที่ port `3101` และ Order รันที่ port `3102` (`getCatalogConfig` / `getOrdersConfig`) | ผ่าน |
| Health | `GET http://localhost:3101/health` และ `GET http://localhost:3102/health` ตอบ `200` | `curl` และเทสได้ `200 OK`: `{"status":"ok","service":"catalog","database":"catalog.sqlite"}` และ `{"status":"ok","service":"orders","database":"orders.sqlite"}` | ผ่าน |
| ขอบเขต | ไม่เปิด DB หรือ import `schema`/`client` ข้าม Service | `bun run check` (`35 pass`, `0 fail`) ผ่าน `does not import schema or client across service boundaries` และ `creates isolated SQLite clients for each service` | ผ่าน |
