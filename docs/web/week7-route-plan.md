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