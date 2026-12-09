# Act 3 — บันทึกผลทดสอบ authentication และ authorization
ชื่อเล่น: ภูผา  เลขที่: 25
| กรณีตรวจ | ผลที่คาด | ผลที่ตรวจจริง | สถานะ (ผ่าน/ไม่ผ่าน/ยังไม่ได้ตรวจ) |
| --- | --- | --- | --- |
| ไม่มี cookie: products | 401 และ UNAUTHENTICATED | `401 {"error":{"code":"UNAUTHENTICATED"}}` | ผ่าน |
| unknown session: products | 401 และ UNAUTHENTICATED | `401 {"error":{"code":"UNAUTHENTICATED"}}` | ผ่าน |
| buyer: products | 200 และรายการสินค้าตาม contract | `200 {"data":[{"id":"notebook","name":"สมุดบันทึก","priceSatang":12900,"available":true},{"id":"pen","name":"ปากกาสีน้ำเงิน","priceSatang":2500,"available":false}]}` | ผ่าน |
| buyer: admin audit | 403 และ FORBIDDEN; ไม่มีข้อมูล audit | `403 {"error":{"code":"FORBIDDEN"}}` | ผ่าน |
| admin: admin audit | 200 และ data.allowed เป็น true | `200 {"data":{"allowed":true}}` | ผ่าน |
| bun test | 4 tests ผ่าน | 4 pass, 0 fail (10 expect() calls) | ผ่าน |
| bun run check | คำสั่งสำเร็จ | lint, typecheck และ test ผ่าน (23 pass, 0 fail) | ผ่าน |
| curl ไม่มี cookie: products | 401 และ UNAUTHENTICATED | `HTTP/1.1 401` `{"error":{"code":"UNAUTHENTICATED"}}` | ผ่าน |
| curl buyer: products | 200 และรายการสินค้าตาม contract | `HTTP/1.1 200` `{"data":[{"id":"notebook","name":"สมุดบันทึก","priceSatang":12900,"available":true},{"id":"pen","name":"ปากกาสีน้ำเงิน","priceSatang":2500,"available":false}]}` | ผ่าน |
| curl buyer: admin audit | 403 และ FORBIDDEN; ไม่มีข้อมูล audit | `HTTP/1.1 403` `{"error":{"code":"FORBIDDEN"}}` | ผ่าน |
| curl admin: admin audit | 200 และ data.allowed เป็น true | `HTTP/1.1 200` `{"data":{"allowed":true}}` | ผ่าน |

บันทึก output จริงของ test/check และ status/body จาก curl:

### bun test

```bash
phabie@DESKTOP-AMOLDS8:~/Tosakul_Work/Xkalux_Learn_Tosakul/microservices$ bun test test/auth.test.ts
bun test v1.4.5 (a7733435c)

test/auth.test.ts:
✓ rejects a request without a session [10.19ms]
✓ rejects an unknown session [0.37ms]
✓ allows buyer product access but denies admin audit [2.07ms]
✓ allows the seeded admin session to access admin audit [0.14ms]

 4 pass
 0 fail
 10 expect() calls
Ran 4 tests across 1 file. [59.00ms]
```

### bun run check
```bash
phabie@DESKTOP-AMOLDS8:~/Tosakul_Work/Xkalux_Learn_Tosakul/microservices$ bun run check
$ bun run lint && bun run typecheck && bun run test
$ eslint .
$ tsc --noEmit
$ bun test
bun test v1.4.5 (a7733435c)

test/auth.test.ts:
✓ rejects a request without a session [8.48ms]
✓ rejects an unknown session [0.33ms]
✓ allows buyer product access but denies admin audit [0.52ms]
✓ allows the seeded admin session to access admin audit [0.10ms]

test/catalog.test.ts:
✓ คืน fixture ทั้งหมดเมื่อไม่ส่ง available [11.12ms]
✓ กรอง available=true [0.33ms]
✓ กรอง available=false [0.16ms]
✓ ปฏิเสธ available=yes ด้วย error body ตามข้อเสนอ [0.25ms]
✓ ปฏิเสธ available= ด้วย status และ body เดียวกัน [0.10ms]

test/health.test.ts:
✓ health route > returns the validated health response [0.68ms]

test/week2-product.test.ts:
✓ quantity 1 [0.04ms]
✓ quantity 2 [0.02ms]
✓ quantity 5 [0.02ms]
✓ zero quantity [0.02ms]
✓ quantity above five [0.02ms]
✓ fractional quantity
✓ unavailable product [0.02ms]
✓ product remains unchanged [0.02ms]
✓ unavailable pen product [0.02ms]

src/db/schema.test.ts:
✓ ข้อมูลถูกต้องบันทึกสำเร็จและ isActive เริ่มต้นเป็น true [11.18ms]
✓ code ซ้ำถูกปฏิเสธด้วย UNIQUE [1.05ms]
✓ name เป็น NULL ถูกปฏิเสธด้วย NOT NULL [0.79ms]
✓ id เป็น NULL ถูกปฏิเสธด้วย NOT NULL [1.10ms]

 23 pass
 0 fail
 37 expect() calls
Ran 23 tests across 5 files. [106.00ms]
```

### Curl
```bash
# 1. ไม่มี cookie -> 401 UNAUTHENTICATED
HTTP/1.1 401 Unauthorized
Content-Type: application/json;charset=utf-8
Date: Wed, 09 Dec 2026 14:53:12 GMT
Content-Length: 36

{"error":{"code":"UNAUTHENTICATED"}}
```
```bash
# 2. buyer ดูสินค้า -> 200 OK
HTTP/1.1 200 OK
Content-Type: application/json;charset=utf-8
Date: Wed, 09 Dec 2026 14:53:12 GMT
Content-Length: 207

{"data":[{"id":"notebook","name":"สมุดบันทึก","priceSatang":12900,"available":true},{"id":"pen","name":"ปากกาสีน้ำเงิน","priceSatang":2500,"available":false}]}
```
```bash
# 3. buyer ยิง admin audit -> 403 FORBIDDEN
HTTP/1.1 403 Forbidden
Content-Type: application/json;charset=utf-8
Date: Wed, 09 Dec 2026 14:53:12 GMT
Content-Length: 30

{"error":{"code":"FORBIDDEN"}}
```
```bash
# 4. admin ยิง admin audit -> 200 OK
HTTP/1.1 200 OK
Content-Type: application/json;charset=utf-8
Date: Wed, 09 Dec 2026 14:53:12 GMT
Content-Length: 25

{"data":{"allowed":true}}
```

### คำอธิบายรายบุคคล:
จากที่ทำและเทสต์จริง ระบบจะดูค่า cookie `session` เพื่อเช็กว่าเป็นใครก่อน ถ้าไม่มีหรือหาไม่เจอจะคืน `401` แต่ถ้ามีตัวตนแล้วเข้าหน้า `/product` จะดูได้ทั้ง buyer และ admin ส่วน `/admin/audit` เข้าได้เฉพาะ admin ถ้า buyer เข้าจะโดน `403` และไม่เห็นข้อมูล audit เทสต์ด้วย `bun test` ผ่านครบและ `bun run check` ผ่านทั้งหมด ส่วนการเทสต์ด้วย `curl` ทำเพื่อเช็กกับเซิร์ฟเวอร์ที่รันเปิดพอร์ตจริง ซึ่งผลออกมาตรงตามแผนและผ่านทุกกรณี