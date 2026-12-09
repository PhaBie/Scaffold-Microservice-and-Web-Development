# Week 7 Authentication Demo Contract
Status: PROPOSED — local teaching fixture only

## Endpoint: GET /api/v1/week7/demo/product

| Cookie / session | ผู้ใช้ / role | Status ที่คาด | Response body ที่คาด | ข้อมูลที่ห้ามคืน |
| --- | --- | --- | --- | --- |
| ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า (`notebook`, `pen`) |
| unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า (`notebook`, `pen`) |
| week7-test-buyer | buyer-01 / buyer | 200 | {"data":[{"id":"notebook","name":"สมุดบันทึก","priceSatang":12900,"available":true},{"id":"pen","name":"ปากกาสีน้ำเงิน","priceSatang":2500,"available":false}]} | ข้อมูล admin audit |
| week7-test-admin | admin-01 / admin | 200 | {"data":[{"id":"notebook","name":"สมุดบันทึก","priceSatang":12900,"available":true},{"id":"pen","name":"ปากกาสีน้ำเงิน","priceSatang":2500,"available":false}]} | ข้อมูลลับภายในระบบ |

---

## Endpoint: GET /api/v1/week7/demo/admin/audit

| Cookie / session | ผู้ใช้ / role | Status ที่คาด | Response body ที่คาด | ข้อมูลที่ห้ามคืน |
| --- | --- | --- | --- | --- |
| ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin audit (`{"data":{"allowed":true}}`) |
| unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin audit (`{"data":{"allowed":true}}`) |
| week7-test-buyer | buyer-01 / buyer | 403 | {"error":{"code":"FORBIDDEN"}} | ข้อมูล admin audit (`{"data":{"allowed":true}}`) |
| week7-test-admin | admin-01 / admin | 200 | {"data":{"allowed":true}} | ข้อมูลลับอื่นนอกขอบเขต |

## คำอธิบายรายบุคคล

ระบบเช็ค 2 อย่างคือ เป็นสถานะอะไร กับ มีสิทธิ์ไหม

ถ้ายังไม่เคยล็อกอิน ไม่มี cookie ระบบจะไล่กลับด้วย 401 (UNAUTHENTICATED)
ถ้าล็อกอินแล้ว หน้าดูสินค้า (/product) ดูได้ทั้ง buyer และ admin

แต่หน้าหลังบ้าน (/admin/audit) เข้าได้แค่ admin 
ถ้าเป็น buyer จะโดนบล็อกด้วย 403 (FORBIDDEN) เพราะรู้ว่าเป็นใคร แต่ไม่มีสิทธิ์เข้าไป

**อธิบายว่าข้อมูลสมมติและ PROPOSED ไม่ใช่หลักฐานว่าระบบทำงานจริง**