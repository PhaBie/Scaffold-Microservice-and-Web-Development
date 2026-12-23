# Week 9 checkpoint
- Branch: `week8-web`
- OS / runtime version: Linux WSL2 (`6.6.87.2-microsoft-standard-WSL2`), Bun `1.4.2`, Drizzle ORM `0.45.3`, Elysia `1.4.30`
- Working directory และคำสั่งที่ใช้:
  - `microservices/`: `bun --watch services/catalog/src/index.ts`, `bun --watch services/orders/src/index.ts`
  - `microservices/`: `curl -i http://localhost:3101/health`, `curl -i http://localhost:3102/health`
  - `microservices/`: `bunx drizzle-kit generate --config=services/catalog/drizzle.config.ts`, `bunx drizzle-kit generate --config=services/orders/drizzle.config.ts`
  - `microservices/`: `bunx drizzle-kit migrate --config=services/catalog/drizzle.config.ts` (ไม่ผ่านเนื่องจากโปรเจกต์ใช้ `bun:sqlite` จึงรัน migrate ผ่าน `drizzle-orm/bun-sqlite/migrator` แทน)
  - `microservices/`: `bun run check` (`eslint . && tsc --noEmit && bun test`)
  - repository root: `git status -s`
- ผู้ตรวจ / วันที่: ต่อสกุล (ภูผา) / 2026-12-23

## ผลตรวจร่วม
| กรณีที่ตรวจ | ผลที่คาด | ผลจริง | สถานะ |
| --- | --- | --- | --- |
| Catalog health | HTTP 200 และระบุชื่อ Catalog + ฐานข้อมูล | ผู้เรียนยิง `curl -i http://localhost:3101/health` ได้ `HTTP/1.1 200 OK` และเทสใน `test/week9-services-boundary.test.ts` ยืนยัน `{ status: "ok", service: "catalog", database: "catalog.sqlite" }` (ปิด DB ตอบ `503`) | ผ่าน |
| Order health | HTTP 200 และระบุชื่อ Order + ฐานข้อมูล | ผู้เรียนยิง `curl -i http://localhost:3102/health` ได้ `HTTP/1.1 200 OK` และเทสใน `test/week9-services-boundary.test.ts` ยืนยัน `{ status: "ok", service: "orders", database: "orders.sqlite" }` (ปิด DB ตอบ `503`) | ผ่าน |
| migration / check | ตรวจ output จริง | `drizzle-kit generate` ผ่านทั้ง 2 Service (`0000_wakeful_nebula.sql` / `0000_optimal_molly_hayes.sql`); migrate ผ่าน `drizzle-orm/bun-sqlite/migrator` พบตาราง Catalog: `__drizzle_migrations`, `products` และ Order: `__drizzle_migrations`, `orders`, `order_items`; `bun run check` ผ่าน (`35 pass`, `0 fail`, `100 expect() calls`) | ผ่าน |
| ขอบเขต DB / imports | ไม่เข้าถึงข้าม Service โดยตรง | เทส `does not import schema or client across service boundaries` และ `creates isolated SQLite clients for each service` ผ่าน ไม่พบการอ้าง `services/orders` / `orders.sqlite` ใน Catalog หรือ `services/catalog` / `catalog.sqlite` ใน Order | ผ่าน |
| Git status / diff | เฉพาะไฟล์ใน scope; ไม่ stage SQLite ทดสอบ | `git status -s` มีเฉพาะ `docs/microservices/week9-boundary-map.md`, `microservices/services/catalog/**`, `microservices/services/orders/**`, `microservices/test/week9-services-boundary.test.ts` และไฟล์บันทึกนี้ ไม่มี `.sqlite` ถูก stage และไม่แก้ `microservices/src/`, `package.json`, `bun.lock` | ผ่าน |

- ข้อผิดพลาดหรือสิ่งที่ยังไม่ได้ตรวจ:
  - `bunx drizzle-kit migrate` ใช้งานตรง ๆ ไม่ได้เพราะ CLI ต้องการ `better-sqlite3` หรือ `@libsql/client` ขณะที่โปรเจกต์ใช้ `bun:sqlite`
  - ยังไม่ได้ทดสอบ business endpoint, auth, หรือ HTTP call ข้าม Service (อยู่นอกขอบเขต Week 9)
  - ไฟล์ `microservices/test/week9-services-boundary.test.ts` ถูกสร้างเพิ่มไว้นอกเหนือ `microservices/services/**` เพื่อใช้ทำ Red→Green
- แนวทางแก้และผลตรวจซ้ำ:
  - ใช้ `drizzle-orm/bun-sqlite/migrator` apply migration ให้ทั้ง `catalog.sqlite` และ `orders.sqlite` แล้วตรวจรายชื่อตารางจริงผ่าน `sqlite_master`
  - เพิ่มฟิลด์ `database` ใน response ของ `GET /health` ทั้งสอง Service ให้ตรงกับ prompt แล้วรัน `bun run check` ผ่านครบ `35 pass`, `0 fail`

## คำตอบรายบุคคล
- ชื่อผู้เรียน: ต่อสกุล (ภูผา)
- คำถาม / คำตอบด้วยตนเอง:
  - คำถาม: หาก Order นำ schema ตารางสินค้าของ Catalog มาใช้โดยตรง จะขัดกับหลักการที่แต่ละ Service ดูแลข้อมูลของตนเองอย่างไร?
  - คำตอบ: จะทำให้ Order ผูกติดกับโครงสร้างฐานข้อมูลภายในของ Catalog เมื่อ Catalog เปลี่ยนคอลัมน์หรือ schema จะกระทบ Order ตามไปด้วย แยก migrate/deploy อิสระไม่ได้ และเสี่ยงดึงราคาปัจจุบันมาทับ snapshot (`productNameSnapshot`, `unitPriceCents`) ณ เวลาสั่งซื้อ แนวทางที่ถูกคือเก็บ `productId` เป็นรหัสอ้างอิงธรรมดา + snapshot ของตัวเอง และสื่อสารข้อมูลสินค้าผ่าน API contract ใน Week 10
- Feedback / สิ่งที่ต้องตรวจซ้ำ:
  - ย้ำว่า `GET /health` ตอบ `200` ยืนยันเพียงว่าแต่ละ Service ต่อฐานข้อมูลของตัวเองด้วย `SELECT 1 AS ready` ได้ ยังไม่พิสูจน์การสร้างคำสั่งซื้อหรือการสื่อสารข้าม Service
  - ควรแยก branch สำหรับ Week 9 ก่อน push หากต้องการแยก PR ออกจาก `week8-web`
