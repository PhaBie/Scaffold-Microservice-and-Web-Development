# Week 7 Authentication Plan
สถานะ: PROPOSED — local teaching fixture only

| Endpoint | Cookie / session | ผู้ใช้ / role | Status ที่คาด | Response body ที่คาด | ข้อมูลที่ห้ามคืน | เหตุผล |
| --- | --- | --- | --- | --- | --- | --- |
| GET /api/v1/week7/demo/product | ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า (`notebook`, `pen`) | ยังยืนยันตัวตนไม่ได้ |
| GET /api/v1/week7/demo/product | unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | รายการสินค้า (`notebook`, `pen`) | ไม่พบ session ในระบบ |
| GET /api/v1/week7/demo/product | week7-test-buyer | buyer-01 / buyer | 200 | {"data":[{"id":"notebook","name":"สมุดบันทึก","priceSatang":12900,"available":true},{"id":"pen","name":"ปากกาสีน้ำเงิน","priceSatang":2500,"available":false}]} | ข้อมูล admin audit | ยืนยันตัวตนแล้วและมีสิทธิ์ดูรายการ |
| GET /api/v1/week7/demo/product | week7-test-admin | admin-01 / admin | 200 | {"data":[{"id":"notebook","name":"สมุดบันทึก","priceSatang":12900,"available":true},{"id":"pen","name":"ปากกาสีน้ำเงิน","priceSatang":2500,"available":false}]} | ข้อมูล admin audit จาก endpoint นี้ | ยืนยันตัวตนแล้วและมีสิทธิ์ดูรายการ |
| GET /api/v1/week7/demo/admin/audit | ไม่มี cookie | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin audit | ยังยืนยันตัวตนไม่ได้ |
| GET /api/v1/week7/demo/admin/audit | unknown | ไม่มี | 401 | {"error":{"code":"UNAUTHENTICATED"}} | ข้อมูล admin audit | ไม่พบ session ในระบบ |
| GET /api/v1/week7/demo/admin/audit | week7-test-buyer | buyer-01 / buyer | 403 | {"error":{"code":"FORBIDDEN"}} | ข้อมูล admin audit | รู้ตัวตนแล้วแต่ไม่มีสิทธิ์เข้าถึงส่วน admin |
| GET /api/v1/week7/demo/admin/audit | week7-test-admin | admin-01 / admin | 200 | {"data":{"allowed":true}} | ข้อมูลลับอื่นนอกขอบเขต | ยืนยันตัวตนแล้วและมีสิทธิ์ admin |