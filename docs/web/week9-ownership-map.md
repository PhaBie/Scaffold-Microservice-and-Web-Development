# Ownership map

- **Page และ state**: `web/src/routes/week8/+page.svelte` (และเตรียมใช้งานต่อใน Week 9) ดูแล UI ฟอร์ม (`productId`, `quantityInput`), client-side validation (`validateClientInput`), และ state ของหน้า (`status`: `'idle' | 'submitting' | 'success' | 'error'`, `statusMessage`, `errorMessage`, `orderSummary`, `submitCount`, `requestCount`)
- **API client**: แยกออกไปไว้ที่ `web/src/lib/api/week9OrdersClient.ts` (สร้างใน Action 2) ทำหน้าที่เรียก `fetch('/api/week8/orders', ...)` ด้วย `POST`, ตรวจสอบ HTTP status และโครงสร้าง response (`201`, `422`, `500`, network error) แล้วคืนผลลัพธ์ที่มี type ชัดเจนให้ page
- **Web mock**: `web/src/routes/api/week8/orders/+server.ts` (`POST /api/week8/orders`) ใช้ข้อมูลจาก `WEEK8_MOCK_CATALOG` (`web/src/lib/week8/mockCatalog.ts`) ตรวจ `productId`, สถานะ `available`, และ `quantity` (จำนวนเต็ม `1–99`) แล้วคำนวณ `totalPrice` และตอบกลับตาม contract เดิม (`201` หรือ `422`)
- **Component**: ยังไม่แยก component เพิ่ม เพราะฟอร์มสั่งซื้อใช้งานเฉพาะในหน้าเดียว หากแยกตอนนี้จะเพิ่มความซับซ้อนโดยไม่จำเป็น
- **Request body**: JSON `{ productId: string, quantity: number }` เท่านั้น (ไม่ส่ง `price`, `total`, `ownerId` หรือ `status`)
- **Response และข้อผิดพลาด**:
  - **Success (`201`)**: `OrderSuccessResponse` (`orderId`, `status: 'created'`, `productId`, `productName`, `unitPrice`, `quantity`, `totalPrice` หน่วยสตางค์)
  - **HTTP error (`422`)**: `OrderValidationErrorResponse` (`error: string`, `code: 'INVALID_PAYLOAD' | 'PRODUCT_NOT_FOUND' | 'PRODUCT_UNAVAILABLE' | 'INVALID_QUANTITY'`) แสดงข้อความจาก server และคงค่าฟอร์มไว้
  - **Server error (`>= 500`)**: แจ้งข้อผิดพลาดของระบบ (`500`) คงค่าฟอร์มไว้ และเปิดปุ่ม `ลองใหม่`
  - **Network error**: จับ exception จาก `fetch` แจ้งไม่สามารถเชื่อมต่อเครือข่ายได้ คงค่าฟอร์มไว้ และเปิดปุ่ม `ลองใหม่`

# Acceptance cases

| กรณี | ข้อมูลเข้า | ส่ง request หรือไม่ | ผลที่คาดบนหน้าจอ |
| --- | --- | --- | --- |
| ข้อมูลถูกต้อง (ขอบล่าง) | `productId = 'notebook'`, `quantity = 1` | ส่ง `POST /api/week8/orders` | แสดง `สั่งซื้อสำเร็จ: สมุด 1 ชิ้น รวม 12900 สตางค์` และสรุปคำสั่งซื้อ |
| ข้อมูลถูกต้อง (ปกติ) | `productId = 'notebook'`, `quantity = 2` | ส่ง `POST /api/week8/orders` | แสดง `สั่งซื้อสำเร็จ: สมุด 2 ชิ้น รวม 25800 สตางค์` และยอดรวมจาก response |
| ข้อมูลถูกต้อง (ขอบบน) | `productId = 'notebook'`, `quantity = 99` | ส่ง `POST /api/week8/orders` | แสดง `สั่งซื้อสำเร็จ: สมุด 99 ชิ้น รวม 1277100 สตางค์` |
| จำนวนไม่ถูกต้อง (ว่าง / `0` / `100` / `1.5`) | `quantityInput` เป็น `""`, `"0"`, `"100"`, `"1.5"` | ไม่ส่ง request | แสดง `กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99` และไม่แสดงสรุปคำสั่งซื้อ |
| สินค้าไม่พร้อมจำหน่าย (`422`) | `productId = 'pen'`, `quantity = 2` | ส่ง `POST /api/week8/orders` | mock ตอบ `422`, แสดง `สินค้าหมดหรือไม่พร้อมจำหน่าย กรุณาเลือกสินค้าอื่น` และคงค่าฟอร์ม |
| Server error (`500`) และลองใหม่ | `productId = 'notebook'`, `quantity = 2` (mock ตอบ `500`) | ส่ง `POST /api/week8/orders` | แจ้งข้อผิดพลาดของระบบ (`500`), คงค่าฟอร์ม, กด `ลองใหม่` แล้วสำเร็จ |
| Network error และลองใหม่ | `productId = 'notebook'`, `quantity = 2` (aborted) | ส่ง `POST /api/week8/orders` | แจ้งไม่สามารถเชื่อมต่อเครือข่ายได้, คงค่าฟอร์ม, กด `ลองใหม่` แล้วสำเร็จ |
| ระหว่างรอ response (`submitting`) | หน่วง response ของ `POST /api/week8/orders` | ส่ง `POST /api/week8/orders` 1 ครั้ง | แสดง `กำลังส่งคำสั่งซื้อ...`, ปุ่มถูก `disabled` และกดซ้ำไม่ส่ง request เพิ่ม |

# Contract และ changeover

- **ปลายทาง mock**: `/api/week8/orders` (`web/src/routes/api/week8/orders/+server.ts`)
- **contract จริง**: ยังไม่ accepted (เป็นแผนเชื่อมต่อกับ Order Service จริงใน Week 10)
- **หลักฐานที่ต้องมี**: ต้องตรวจ URL, รูปแบบ request/response (`OrderRequestPayload`, `OrderSuccessResponse`, `OrderValidationErrorResponse`), status code และ auth/session ร่วมกับเจ้าของ service ใน `docs/contracts/` ก่อนสลับจาก mock ไป service จริง
