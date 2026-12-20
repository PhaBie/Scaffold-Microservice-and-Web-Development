# แผนหน้าเว็บ Week 7
## Route plan
| URL | ไฟล์หน้า | เมนูร่วม / layout | แหล่งข้อมูล | สิ่งที่คาดว่าเห็น |
| --- | --- | --- | --- | --- |
| web/src/route/week7 | +page.svelte | week7/+layout.svelte | static/week7/resources.json จาก +page.ts | แสดงรายการข้อมูลสินค้าและภาพรวมของหน้าเว็บนี้ |
| web/src/route/week7/account | week7/account/+page.svelte | week7/+layout.svelte | ไม่มีข้อมูลรายการ | หน้าแสดงข้อมูลบัญชี |

## Page outline
- /week7: ชื่อร้าน, แถบหมวดสินค้า, login/logout มุมขวาบน , ตะกร้าสินค้า, การ์ดสินค้า และ Footer ด้านล่าง
- /week7/account: เมนู, ชื่อหน้าบัญชี , รายละเอียดคำสั่งซื้อ

## DOM map
- /week7: header มี h1(ชื่อร้านค้า) , nav(เมนู) , button
    main(เนื้อหาทั้งหมดรวมถึงสินค้า) มี h1, button, p และ ul ที่มี li

- /week7/account: h1(หัวข้อว่าเป็นหน้าบัญชี) , main มี h1 และ p

## คำอธิบายแผน
- /week7/account มาจากโฟลเดอร์ account ภายใต้ web/src/routes/week7
- เมนูอยู่ใน +layout.svelte เพราะทั้งสองหน้าใช้เมนูเดียวกัน
- หน้าบัญชีไม่ได้โหลดข้อมูลชุดเดียวกันโดยอัตโนมัติ ปุ่ม login/logout เป็นการเปลี่ยนสถานะ UI เท่านั้น (ยังไม่ได้ตรวจสิทธ์ของจริง)

## Action 2 — ผลการตรวจ
```
| กรณีที่ตรวจ | ผลที่คาด | ผลที่ตรวจจริง | สถานะ |

| หน้า /week7 | เห็นหน้าเว็บและรายการสินค้า | เห็นหน้าเว็บและรายการสินค้า | ผ่าน |

| ข้อมูลว่าง | แสดงข้อความไม่มีรายการ | ไม่พบ resources ใน mock | ผ่าน |

| ข้อมูลผิดรูปแบบ | แสดงข้อความผิดพลาด | ข้อมูลตัวอย่างไม่ตรงรูปแบบ | ผ่าน |

| เปิดหน้าบัญชีโดยตรง | แสดงหน้าบัญชีตัวอย่าง | แสดงหน้า account ได้โดยไม่ต้อง Login | ผ่าน |
```

อธิบาย load, การตรวจข้อมูล และข้อจำกัด demo: `load` ใน `+page.ts` ใช้ `fetch` อ่าน `/week7/resources.json` ซึ่งเป็น mock ของ Web เอง (ไม่เรียก Microservice API) แล้วคืนค่า `state`, `resources`, `message` โดยแยกกรณี ready, empty, http-error, network-error และ invalid-data การตรวจข้อมูลใช้ `isResourceList` เช็คว่าทุกรายการมี `id`, `code`, `name` เป็นข้อความ, `price` เป็นตัวเลข และ `isActive` เป็น boolean ถ้าผิดแม้รายการเดียวจะไม่แสดงรายการเลย ข้อจำกัดของ demo: การเข้าสู่ระบบตัวอย่างเปลี่ยนเฉพาะสถานะบนหน้า UI ไม่มีการตรวจสิทธิ์จริง หน้าบัญชีเปิดตรงได้โดยไม่ต้องล็อกอิน และข้อมูลมาจากไฟล์ static จึงไม่ได้ป้องกันข้อมูลใน API


## Action 3 — ผลการทดสอบ
- วันที่ตรวจ: 20/12/2026
- คำสั่ง: `bun run test:e2e -- e2e/week7-routing-load.spec.ts` (รันที่โฟลเดอร์ `web/`)
- ผลที่คาด: ทั้ง 8 เทสต์ผ่าน
- ผลจริง: 8 passed (2.3s) รอบแรกเทสต์ "loads layout and resources from the Web mock" ล้มเพราะคาดหา "USB-C Adapter" ซึ่งไม่ตรงกับข้อมูลใน `static/week7/resources.json` (สมุดบันทึก, ปากกา) จึงแก้เทสต์ให้ตรงกับข้อมูลจริงแล้วรันใหม่ ผ่านทั้งหมด เพราะต้องแก้ให้ข้อมูลเป็นของตัวเอง ไม่ใช่ ข้อมูลตัวอย่าง
```
Running 8 tests using 2 workers

  ✓  1 [chromium] › e2e/week7-routing-load.spec.ts:3:0 › loads layout and resources from the Web mock (391ms)
  ✓  2 [chromium] › e2e/week7-routing-load.spec.ts:21:0 › demo login changes UI state and can sign out (445ms)
  ✓  3 …romium] › e2e/week7-routing-load.spec.ts:35:0 › account preview is directly accessible and not protected (182ms)
  ✓  4 …um] › e2e/week7-routing-load.spec.ts:44:0 › shows empty state from an empty fixture on client navigation (258ms)
  ✓  5 [chromium] › e2e/week7-routing-load.spec.ts:53:0 › shows an HTTP error for a missing fixture response (212ms)
  ✓  6 …omium] › e2e/week7-routing-load.spec.ts:62:0 › shows a network error when the fixture request is aborted (208ms)
  ✓  7 [chromium] › e2e/week7-routing-load.spec.ts:69:0 › rejects JSON with the wrong shape (212ms)
  ✓  8 [chromium] › e2e/week7-routing-load.spec.ts:83:0 › shows empty state (195ms)

  8 passed (2.3s)
```

- คำสั่ง: `bun run check` (รันที่โฟลเดอร์ `web/`)

- ผลจริง: Bun run check ผ่านหมดไม่มี Error
```
phabie@DESKTOP-AMOLDS8:~/Tosakul_Work/Scaffold-Microservice-and-Web-Development/web$ bun run check
$ bun run lint && bun run typecheck && bun run test
$ eslint .
$ svelte-kit sync && svelte-check --tsconfig ./tsconfig.json
Loading svelte-check in workspace: /home/phabie/Tosakul_Work/Scaffold-Microservice-and-Web-Development/web
Getting Svelte diagnostics...

svelte-check found 0 errors and 0 warnings

```

- คำตอบเรื่องการเปิด account โดยตรง: เปิด `/week7/account` ได้ทันทีโดยไม่ต้องเข้าสู่ระบบ เห็นหัวข้อ "หน้า account preview" และข้อความ "ไม่มี authorization check" แปลว่าหน้านี้ไม่ได้ถูกป้องกัน การเข้าสู่ระบบตัวอย่างเปลี่ยนเฉพาะสถานะบนหน้า UI เพื่อใช้เทส state ยังไม่ได้มีการเชื่อม และ ตรวจ ฐานข้อมูลกันจริงๆ