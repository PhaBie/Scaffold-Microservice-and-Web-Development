# Week 8 Checkpoint Record

- ชื่อผู้เรียน: ต่อสกุล (ภูผา)
- Branch: `main`
- สภาพแวดล้อม: Bun 1.4.2, Linux WSL2 (`6.6.87.2-microsoft-standard-WSL2`), `@playwright/test` 1.64.0 (Chromium), SvelteKit 3.0.1 / Vite 8.3.3 (`http://127.0.0.1:4173`)
- วันที่ตรวจ: 2026-12-23

## คำสั่งและผลที่รันจริง
- คำสั่ง (รันจาก `web/`):
  - `bun run lint && bun run typecheck && bun run test:e2e -- e2e/week8-order-flow.spec.ts`
  - `bun run test:e2e -- e2e/week8-order-flow.spec.ts`
  - `bun run check`
- Output จริง:
  - `eslint .`: ผ่าน (0 errors)
  - `svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`: `svelte-check found 0 errors and 0 warnings`
  - `vite build`: `✓ built in 323ms` (SSR) และ `✓ built in 250ms` (client)
  - `playwright test "e2e/week8-order-flow.spec.ts"`: `12 passed (3.6s)`
  - `bun run check` (รวมทุกสัปดาห์ใน `web/`): `35 passed (6.4s)`

## ผลการทดสอบ
| กรณี | ผลที่คาด | ผลที่ตรวจจริง | สถานะ |
| --- | --- | --- | --- |
| ขอบล่างถูกต้อง (`notebook`, จำนวน `1`) | ส่ง `POST /api/week8/orders` และแสดงสรุป `12900 สตางค์` | `submits valid lower boundary quantity (1) and renders order summary` ผ่าน — แสดง `สั่งซื้อสำเร็จ: สมุด 1 ชิ้น รวม 12900 สตางค์` และ payload ตรง (`{ productId: 'notebook', quantity: 1 }`) | ผ่าน |
| ปกติสำเร็จ (`notebook`, จำนวน `2`) | ส่ง `POST /api/week8/orders` และแสดงสรุป `25800 สตางค์` | `submits valid normal quantity (2) and renders total price from response` ผ่าน — แสดง `25800 สตางค์` จาก response และ payload ตรง | ผ่าน |
| ขอบบนถูกต้อง (`notebook`, จำนวน `99`) | ส่ง `POST /api/week8/orders` และแสดงสรุป `1277100 สตางค์` | `submits valid upper boundary quantity (99) and renders order summary` ผ่าน — แสดง `สั่งซื้อสำเร็จ: สมุด 99 ชิ้น รวม 1277100 สตางค์` | ผ่าน |
| เว้นว่างจำนวน (`""`) | แจ้งเตือนและไม่ส่ง request | `rejects blank quantity before sending` ผ่าน — แสดง `กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99` และ `requests` = `0` | ผ่าน |
| จำนวน `0` | แจ้งเตือนและไม่ส่ง request | `rejects quantity zero before sending` ผ่าน — แสดง `กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99`, ไม่แสดงสรุป, `requests` = `0` | ผ่าน |
| จำนวนเกินเกณฑ์ (`100`) | แจ้งเตือนและไม่ส่ง request | `rejects quantity over 99 (100) before sending` ผ่าน — แสดง `กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99` และ `requests` = `0` | ผ่าน |
| จำนวนทศนิยม (`1.5`) | แจ้งเตือนและไม่ส่ง request | `rejects non-integer quantity (1.5) before sending` ผ่าน — แสดง `กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99` และ `requests` = `0` | ผ่าน |
| สินค้าไม่พร้อมจำหน่าย (`pen`, `422`) | ส่ง request แล้ว mock ตอบ `422`, แสดงข้อความแจ้งและเก็บค่าฟอร์ม | `shows 422 error for unavailable product and preserves form values` ผ่าน — แสดง `สินค้าหมดหรือไม่พร้อมจำหน่าย กรุณาเลือกสินค้าอื่น`, คงค่า `pen` และ `2`, ไม่แสดงสรุป | ผ่าน |
| Server error (`500`) และลองใหม่ | แสดงข้อความ 500, เก็บค่าเดิม, กด `ลองใหม่` แล้วสำเร็จ | `handles 500 server error, preserves input, and succeeds on retry` ผ่าน (และทดลองในเบราว์เซอร์จริงผ่าน DevTools Console) — คงค่า `notebook`/`2` และสำเร็จเมื่อกด `ลองใหม่` | ผ่าน |
| Network error และลองใหม่ | แสดงข้อความเชื่อมต่อไม่ได้, เก็บค่าเดิม, กด `ลองใหม่` แล้วสำเร็จ | `handles network error, preserves input, and succeeds on retry` ผ่าน (และทดลองในเบราว์เซอร์จริงผ่านโหมด Offline) — แสดง `ไม่สามารถเชื่อมต่อเครือข่ายได้` และสำเร็จเมื่อกด `ลองใหม่` | ผ่าน |
| ยิงข้อมูลผิดเข้า endpoint โดยตรง (`422`) | Mock endpoint ปฏิเสธด้วย HTTP `422` | `returns 422 when sending invalid payload directly to endpoint` ผ่าน — ได้ `422` ทั้ง `INVALID_QUANTITY`, `PRODUCT_NOT_FOUND`, `PRODUCT_UNAVAILABLE` | ผ่าน |
| ระหว่างรอ (`submitting` / pending) | ปุ่มเปลี่ยนเป็น `กำลังส่งคำสั่งซื้อ...`, `disabled`, และไม่ส่งซ้ำ | `disables submit button while request is in flight and prevents duplicate submit` ผ่าน — ปุ่ม `disabled` ระหว่างหน่วง response และกดซ้ำแล้วมี request เพียง `1` ครั้ง | ผ่าน |

## ตรวจความเข้าใจรายบุคคล
- กรณีสำเร็จ พร้อมชี้ code/test:
  - Code: `web/src/routes/week8/+page.svelte` ตรวจ client input ผ่าน `validateClientInput()` แล้วเรียก `submitOrder()` ส่ง `POST /api/week8/orders` ไปยัง `web/src/routes/api/week8/orders/+server.ts` เพื่อคำนวณ `totalPrice` จาก `WEEK8_MOCK_CATALOG` ใน `web/src/lib/week8/mockCatalog.ts` (`notebook` = `12900` สตางค์) เมื่อได้ `201` จึงแสดงสรุปคำสั่งซื้อจาก response
  - Test: `submits valid lower boundary quantity (1)...`, `submits valid normal quantity (2)...`, และ `submits valid upper boundary quantity (99)...` ใน `web/e2e/week8-order-flow.spec.ts`
- กรณีผิดพลาด พร้อมชี้ code/test:
  - Client-side validation (`""`, `0`, `100`, `1.5`): `isValidQuantity()` ใน `web/src/lib/week8/mockCatalog.ts` และ `validateClientInput()` ใน `web/src/routes/week8/+page.svelte` หยุดก่อนเรียก `fetch` — ตรวจด้วย `rejects blank/zero/over 99/non-integer...` ใน `web/e2e/week8-order-flow.spec.ts`
  - Mock `422` / `500` / Network error: `submitOrder()` ใน `web/src/routes/week8/+page.svelte` แยกจัดการ `422`, `>= 500`, และ `catch` โดยคงค่า `productId` และ `quantityInput` ไว้พร้อมปุ่ม `ลองใหม่` — ตรวจด้วย `shows 422 error...`, `handles 500 server error...`, `handles network error...`, และ `returns 422 when sending invalid payload directly to endpoint`
- Feedback และสิ่งที่ต้องตรวจซ้ำ:
  - ปรับคำสั่งซื้อในเทสและ mock ให้ใช้หน่วย `สตางค์` (`12900` / `2500`) และเพิ่มเคสค่าว่าง, direct `422`, และการป้องกันกดซ้ำระหว่างรอจนครบ
  - สิ่งที่ควรตรวจซ้ำเมื่อเปลี่ยนจาก Web mock ไปต่อกับ Microservice จริงในสัปดาห์ถัดไป: ตรวจสอบ shape ของ response และ status code ให้ตรงกับ contract ของ Microservices

## ข้อจำกัด
- การทดสอบนี้เป็นการทดสอบเฉพาะฝั่ง Web ร่วมกับ **Web mock** (`/api/week8/orders` และ `WEEK8_MOCK_CATALOG`) ไม่ใช่การทดสอบ **Microservice integration** จริง
- เคส `500`, Network error, และการหน่วง pending ใน Playwright จำลองผ่าน `page.route` (`route.fulfill`, `route.abort`, และ `Promise` gate) รวมถึงทดลองซ้ำในเบราว์เซอร์จริงผ่าน Chrome DevTools (โหมด Offline และจำลอง `fetch` 500)
