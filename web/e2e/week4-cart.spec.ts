import { expect, test } from "@playwright/test";

test("เพิ่มสองชิ้นแล้วลบออกทีละชิ้น", async ({ page }) => {
    await page.goto("/week2/index.html");

    await page.locator("#quantity-notebook").fill("2");
    await page.locator('button[data-add-product="notebook"]').click();
    await expect(page.locator("#cart-count")).toHaveText("2");

    await page.locator('button[data-remove-product="notebook"]').click();
    await expect(page.locator("#cart-count")).toHaveText("1");
});

test("จำนวนผิดไม่เปลี่ยนตะกร้าและแสดงข้อผิดพลาด", async ({ page }) => {
    await page.goto("/week2/index.html");

    for (const value of ["", "0", "1.5", "100"]) {
        await page.locator("#quantity-notebook").fill(value);
        await page.locator('button[data-add-product="notebook"]').click();
        await expect(page.locator("#cart-count")).toHaveText("0");
        await expect(page.locator("#error-notebook")).toHaveText(
            "ใส่จำนวนเต็ม 1–99 ชิ้น",
        );
    }
});

test("จำนวนผิดไม่เปลี่ยนตะกร้าและแสดงข้อผิดพลาด", async ({ page }) => {
    await page.goto("/week2/index.html");

    for (const value of ["", "0", "1.5", "100"]) {
        await page.locator("#quantity-notebook").fill(value);
        await page.locator('button[data-add-product="notebook"]').click();
        await expect(page.locator("#cart-count")).toHaveText("0");
        await expect(page.locator("#error-notebook")).toHaveText(
            "ใส่จำนวนเต็ม 1–99 ชิ้น",
        );
    }
});

