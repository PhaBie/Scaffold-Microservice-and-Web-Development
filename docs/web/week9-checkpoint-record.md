# Week 9 Checkpoint Record (Web)

| รายการ | ข้อมูล |
| --- | --- |
| **ชื่อผู้เรียน / Week** | ต่อสกุล (ภูผา) / Week 9 (Web) |
| **Branch** | `week9-ip-action` |
| **Browser / OS** | Chromium (`@playwright/test` 1.64.0) / Linux WSL2 (`6.6.87.2-microsoft-standard-WSL2`), Bun `1.4.2` |

---

## 1. คำสั่งและผลลัพธ์จริง

**คำสั่งที่รัน** (จาก `web/` และ repository root):
```bash
cd web && bun run lint && bun run typecheck && bun run test:e2e -- e2e/week9-api-client.spec.ts e2e/week8-order-flow.spec.ts
git status --short
git diff --check
rg -n "bun:sqlite|drizzle-orm|microservices/" web/src/lib/api/week9OrdersClient.ts web/src/routes/week8/+page.svelte
```

**Output จริง**:
- **`eslint .`**: ผ่าน (`0 errors`)
- **`svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`**: `svelte-check found 0 errors and 0 warnings`
- **`vite build`**: `✓ built in 302ms` (SSR)
- **`playwright test`**: **17 passed, 1 failed (7.7s)**
  - `e2e/week9-api-client.spec.ts`: **6/6 passed** (`201`, `422`, `500`, `network error`, `client validation`, `pending state`)
  - `e2e/week8-order-flow.spec.ts`: **11/12 passed, 1 failed** — `rejects blank quantity before sending` ล้มจาก hydration race (`fill('')` ทำงานก่อน SvelteKit hydrate เสร็จ ทำให้ค่ากลับเป็น `'2'` แล้วส่งสำเร็จใน snapshot)

---

## 2. ผลการทดสอบ

| กรณีตรวจ | ผลที่คาด | ผลจริง | สถานะ |
| --- | --- | --- | --- |
| `201`: ส่ง `productId` และ `quantity` | Client ส่ง `POST /api/week8/orders` ด้วย body เฉพาะ `{ productId, quantity }` และแสดงสรุป | Method=`POST`, path=`/api/week8/orders`, keys=`['productId', 'quantity']`, แสดง `สั่งซื้อสำเร็จ: สมุด 2 ชิ้น รวม 25800 สตางค์` (`W8-9001`) | ผ่าน |
| Client validation (`quantity = 0`) | ไม่ส่ง request และแสดงข้อความแก้ไข | ใน `week9-api-client.spec.ts` แสดง `กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99`, ไม่แสดงสรุป, `requestCount = 0` *(หมายเหตุ: `week8-order-flow.spec.ts:74` เกิด hydration race 1 ครั้งในรอบรันล่าสุด)* | ผ่าน (Week 9 spec) |
| `422`: HTTP validation error | Client แยกเป็น `kind: 'http'` (`422`), แสดงข้อความ, คงค่าฟอร์ม, มีปุ่มลองใหม่ | แสดง `สินค้าหมดหรือไม่พร้อมจำหน่าย กรุณาเลือกสินค้าอื่น`, คงค่า `pen` / `2`, ไม่แสดงสรุป, แสดงปุ่ม `ลองใหม่` | ผ่าน |
| `500`: Server HTTP error | Client แยกเป็น `kind: 'http'` (`500`), แสดงข้อผิดพลาดระบบ, คงค่าฟอร์ม, มีปุ่มลองใหม่ | แสดง `เกิดข้อผิดพลาดของระบบ (500)`, คงค่า `notebook` / `2`, แสดงปุ่ม `ลองใหม่` | ผ่าน |
| Network error (`route.abort`) | Client แยกเป็น `kind: 'network'`, แสดงข้อความเครือข่ายแยกจาก HTTP `500`, มีปุ่มลองใหม่ | แสดง `ไม่สามารถเชื่อมต่อเครือข่ายได้`, คงค่า `notebook` / `2`, แสดงปุ่ม `ลองใหม่` | ผ่าน |
| Pending state (ระหว่างรอ response) | ปุ่มเปลี่ยนเป็น `กำลังส่งคำสั่งซื้อ...`, `disabled`, แสดงสถานะ pending จน response กลับ | ปุ่ม `disabled` และ `role="status"` แสดง `กำลังส่งคำสั่งซื้อ...` ระหว่างหน่วง response; หลังปล่อย response แสดงผลสำเร็จและเปิดปุ่ม `สั่งซื้อ` กลับ | ผ่าน |

---

## 3. การตรวจขอบเขตไฟล์

- **`git status --short`**: มีเฉพาะไฟล์ในขอบเขต Week 9 Web ได้แก่:
  - `docs/web/week9-ownership-map.md`
  - `docs/web/week9-checkpoint-record.md`
  - `web/e2e/week9-api-client.spec.ts`
  - `web/src/lib/api/week9OrdersClient.ts`
  - `web/src/routes/week8/+page.svelte`
  - *(ยืนยันไม่แก้ `web/src/routes/api/week8/orders/+server.ts`, `web/package.json`, `web/bun.lock`, `docs/contracts/`)*
- **`git diff --check`** (exit code `2`):
  - พบคำเตือน `trailing whitespace` (`\r` จาก CRLF) 11 บรรทัดที่เพิ่มใน `web/src/routes/week8/+page.svelte` (บรรทัด 8, 49–54, 56–59) เนื่องจากไฟล์เดิมใน `HEAD` เป็น `CRLF line terminators` อยู่แล้ว ส่วนไฟล์ใหม่เป็น LF ปกติ
- **ค้น dependency ด้วย `rg`**:
  - `rg -n "bun:sqlite|drizzle-orm|microservices/" web/src/lib/api/week9OrdersClient.ts web/src/routes/week8/+page.svelte` → ไม่พบ match (exit code `1`)
  - *ข้อจำกัด*: การค้นเฉพาะ 2 ไฟล์และรูปแบบที่ระบุไม่พิสูจน์ว่าไม่มี dependency อื่นทั้งระบบ

---

## 4. หลักฐานและขอบเขต Contract

- **หลักฐาน / Trace path**:
  - `web/e2e/week9-api-client.spec.ts` (`6/6 passed`)
  - Trace ของเคส hydration race ใน Week 8: `web/test-results/week8-order-flow-Week-8-or-cb4d5-ank-quantity-before-sending-chromium/trace.zip`
- **ข้อจำกัด**: ทดสอบกับ Web mock (`/api/week8/orders`) และ response จำลองผ่าน `page.route` (`route.fulfill`, `route.abort`) ยังไม่ได้เชื่อมต่อหรือทดสอบกับ Microservice จริง
- **Mock target**: `/api/week8/orders` (`web/src/routes/api/week8/orders/+server.ts`)
- **Real target & สิ่งที่ยังขาด**: ปลายทาง Order Service จริงใน Week 10 (ยังไม่ accepted contract ร่วมกับ Microservices สำหรับ business endpoint, auth/session และ response schema สุดท้าย)
- **เหตุผลที่ยังไม่ switch**: Contract ของ Order Service จริงยังไม่ accepted และ Week 9 โฟกัสที่การแยก API client ออกจาก page โดยคงการทำงานกับ Web mock เดิม

---

## 5. User Flow โครงงาน (หัวข้อกลุ่ม: 1. นัดหมายซ่อม)

> หัวข้อ: **นัดหมายซ่อม** (`resources` คือประเภทบริการ เช่น **เปลี่ยนแบตเตอรี่**)

| ส่วนประกอบ | หน้าที่และความพร้อม |
| --- | --- |
| **User flow ที่เลือก** | ผู้ใช้เลือกประเภทบริการซ่อม (เช่น เปลี่ยนแบตเตอรี่), ระบุจำนวน/รายละเอียดการนัดหมาย แล้วกดส่งคำขอ |
| **Page** | หน้าแบบฟอร์มนัดหมายซ่อม (วางแผนตามแนวทาง `web/src/routes/week8/+page.svelte`; ยังไม่ได้สร้าง UI ครบทุกส่วนใน Week 9) |
| **Component ที่ใช้ซ้ำ** | ใช้ `ResourceList` (`web/src/lib/week6/ResourceList.svelte`) สำหรับแสดงรายการบริการได้ ส่วนตัวฟอร์มใช้ในหน้าเดียวจึงยังไม่แยก component เพิ่ม |
| **เจ้าของ State** | Page เป็นเจ้าของ form input, client-side validation และ UI state (`idle`, `submitting`, `success`, `error`) |
| **Client Function** | วางแผนใช้ API client แยกจาก page (เช่น `submitRepairAppointment` รูปแบบเดียวกับ `submitOrderRequest` ใน `web/src/lib/api/week9OrdersClient.ts`) เพื่อส่ง `POST` และแยกผล `ok` / `http` / `network` |
| **Mock / Contract Readiness** | ยังใช้ Web mock / fixture เป็นฐานทดสอบ; **real target, service owner, URL ปลายทางจริง และ contract ของระบบนัดหมายซ่อมยังไม่ทราบ/ยังไม่ accepted** จึงยังไม่สามารถสลับไป service จริงได้ และต้องยืนยัน contract ร่วมกับเจ้าของ service ก่อนเปลี่ยน |
