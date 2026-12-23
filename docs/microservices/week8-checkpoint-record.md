# Week 8 — Checkpoint record
- ผู้เรียน: ต่อสกุล (ภูผา)
- Branch: week8-web
- สภาพแวดล้อม: Bun 1.4.2 บน WSL Ubuntu (`DESKTOP-AMOLDS8`), SQLite `:memory:` ผ่าน `bun:sqlite` + Drizzle ORM
- คำสั่ง: `bun test test/orders.test.ts` (และตรวจทั้งชุดด้วย `bun run check` -> `eslint . && tsc --noEmit && bun test`)
- ผลจริง: `test/orders.test.ts` ผ่านครบ 8/8 (`8 pass`, `0 fail`, `27 expect() calls`, `142.00ms`); `bun run check` ผ่านทั้งชุด (`31 pass`, `0 fail`, `64 expect() calls` across 6 files, `152.00ms`)
- จำนวน tests: 8 (เฉพาะ `test/orders.test.ts`) / 31 (ทั้งชุด `bun run check`) | ผ่าน: 8 / 31 | ไม่ผ่าน: 0 / 0

## กรณีที่ตรวจ
| กรณี | ข้อมูลเข้า | ผลที่คาด | ผลจริง | ผ่าน/ไม่ผ่าน |
|---|---|---|---|---|
| จำนวนที่สั่ง (ขอบเขต 1 และ 5) | `actor=user-a`, `productId=pen-01`, `quantity=1` และ `5` | ผ่านการตรวจจำนวนและคำนวณยอดรวมจากราคาใน DB | `accepts boundary quantities 1 and 5` ผ่าน (`r1.totalCents=12900`, `r5.totalCents=64500`, `orders` = 2) | ผ่าน |
| จำนวนที่สั่ง (ไม่ถูกต้อง) | `actor=user-a`, `productId=pen-01`, `quantity` เป็น `0`, `6`, `-1`, `1.5` | ถูกปฏิเสธและไม่สร้างคำสั่งซื้อใหม่ | `rejects 0, -1, 6, and 1.5 without writing orders` ผ่าน; `orders` ก่อน/หลัง = 0 | ผ่าน |
| สินค้าไม่พบ | `actor=user-a`, `productId=not-found-01`, `quantity=1` | ปฏิเสธด้วย `PRODUCT_NOT_FOUND`, ไม่สร้างคำสั่งซื้อและไม่มีรายการค้าง | `rejects missing product without creating order` ผ่าน; `orders` ก่อน/หลัง = 0 | ผ่าน |
| ราคาเปลี่ยนหลังซื้อ | สร้าง order `pen-01` (`12900`) แล้วแก้ `products` เป็น `Gel Pen Pro` / `14900` | คำสั่งซื้อเดิมยังเก็บชื่อและราคาต่อหน่วยขณะสั่งซื้อ | `preserves snapshot after product price and name change` ผ่าน (`Gel Pen`, `12900`) | ผ่าน |
| เจ้าของยกเลิก `pending` ได้ | `actor=user-a` ยกเลิก order ของตนเองที่สถานะ `pending` | สถานะเปลี่ยนจาก `pending` เป็น `cancelled` | `owner can cancel pending order, but cannot cancel confirmed or cancelled` ผ่าน (`cancelled.status === 'cancelled'`) | ผ่าน |
| ผู้ใช้อื่นยกเลิกคำสั่งซื้อ | `actor=user-b` ขออ่านหรือยกเลิก order ของ `user-a` ที่สถานะ `pending` | ปฏิเสธและสถานะไม่เปลี่ยน | `blocks non-owner from reading or cancelling and preserves status` ผ่าน; `FORBIDDEN`, `orders` = 1 (`status` คง `'pending'`) | ผ่าน |
| สถานะ `confirmed` หรือ `cancelled` | `actor=user-a` ยกเลิกซ้ำหลัง `cancelled` และยกเลิก `ord-confirmed` | ไม่อนุญาตให้ยกเลิกซ้ำและไม่เปลี่ยนสถานะ | `owner can cancel pending order, but cannot cancel confirmed or cancelled` ผ่าน; `INVALID_STATUS_TRANSITION` ทั้งสองเคส | ผ่าน |
| บันทึกรายการสินค้าไม่สำเร็จ (rollback) | `actor=user-a`, `productId=pen-01`, `quantity=2` พร้อม `failInsertOrderItem: true` | `ROLLBACK` และไม่มีคำสั่งซื้อใหม่หรือรายการสินค้าค้าง | `rolls back order when order_items insert fails` ผ่าน; `orders` และ `order_items` ก่อน/หลัง = 0 | ผ่าน |

## การชี้ Test และ Assertion ที่ตรวจแต่ละผลที่คาด (ใน `microservices/test/orders.test.ts`)
- **จำนวน 1 และ 5:** `accepts boundary quantities 1 and 5` -> `expect(r1.totalCents).toBe(12900)`, `expect(r5.totalCents).toBe(64500)`
- **จำนวน 0, -1, 6, 1.5:** `rejects 0, -1, 6, and 1.5 without writing orders` -> `rejects.toBeInstanceOf(OrderError)`, `expect(orderCount.count).toBe(0)`
- **สินค้าไม่พบ:** `rejects missing product without creating order` -> `rejects.toMatchObject({ code: "PRODUCT_NOT_FOUND" })`, `expect(orderCount.count).toBe(0)`
- **ราคาเปลี่ยนหลังซื้อ:** `preserves snapshot after product price and name change` -> `expect(loaded.items?.[0]?.productNameSnapshot).toBe("Gel Pen")`, `expect(loaded.items?.[0]?.unitPriceCents).toBe(12900)`
- **เจ้าของยกเลิก `pending` / ห้ามยกเลิก `confirmed` หรือ `cancelled`:** `owner can cancel pending order, but cannot cancel confirmed or cancelled` -> `expect(cancelled.status).toBe("cancelled")`, `rejects.toMatchObject({ code: "INVALID_STATUS_TRANSITION" })` (ทั้ง order ที่ถูกยกเลิกแล้วและ `ord-confirmed`)
- **ผู้ใช้อื่นอ่าน/ยกเลิกไม่ได้:** `blocks non-owner from reading or cancelling and preserves status` -> `rejects.toMatchObject({ code: "FORBIDDEN" })` (ทั้ง `getOrderForActor` และ `cancelOrder`), `expect(stillPending.status).toBe("pending")`
- **Rollback เมื่อ `order_items` พลาด:** `rolls back order when order_items insert fails` -> `rejects.toThrow("Simulated order_items insert failure")`, `expect(orderCount.count).toBe(0)`, `expect(itemCount.count).toBe(0)`

## ข้อจำกัด
ผลตรวจครอบคลุม service และฐานข้อมูลด้วยข้อมูลจำลอง ยังไม่ยืนยัน API หรือการเข้าสู่ระบบจริง