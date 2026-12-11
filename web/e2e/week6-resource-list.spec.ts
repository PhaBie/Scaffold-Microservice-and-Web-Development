import { expect, test } from '@playwright/test';

const mockUrl = '**/week6/resources.json';
const sample = [
    { id: 'r-001', code: 'E-USB-C', name: 'USB-C Adapter', isActive: true },
    { id: 'r-002', code: 'E-HDMI', name: 'HDMI Cable', isActive: true },
    { id: 'r-003', code: 'E-OLD', name: 'Legacy Charger', isActive: false }
];

test('แสดงสินค้าหลังโหลดสำเร็จ', async ({ page }) => {
    await page.route(mockUrl, route => route.fulfill({ json: sample }));
    await page.goto('/week6');
    await page.getByRole('button', { name: 'โหลดรายการ' }).click();
    for (const item of sample) await expect(page.getByText(item.name)).toBeVisible();
});

test('แสดงข้อความเมื่อรายการว่าง', async ({ page }) => {
    await page.route(mockUrl, route => route.fulfill({ json: [] }));
    await page.goto('/week6');
    await page.getByRole('button', { name: 'โหลดรายการ' }).click();
    await expect(page.getByText('ไม่พบรายการ')).toBeVisible();
});

test('แสดง HTTP 404', async ({ page }) => {
    await page.route(mockUrl, route => route.fulfill({ status: 404, body: 'not found' }));
    await page.goto('/week6');
    await page.getByRole('button', { name: 'โหลดรายการ' }).click();
    await expect(page.getByRole('alert')).toContainText('404');
    await expect(page.getByRole('alert')).toHaveAttribute('data-error-kind', 'http');
});

test('แยก network failure จาก HTTP error', async ({ page }) => {
    await page.route(mockUrl, route => route.abort());
    await page.goto('/week6');
    await page.getByRole('button', { name: 'โหลดรายการ' }).click();
    await expect(page.getByRole('alert')).toContainText('เชื่อมต่อไม่ได้');
    await expect(page.getByRole('alert')).toHaveAttribute('data-error-kind', 'network');
});

test('ปฏิเสธข้อมูลผิดรูปแบบ', async ({ page }) => {
    await page.route(mockUrl, route => route.fulfill({
        json: [{ id: 'bad', code: 7, name: 'Bad row', isActive: true }]
    }));
    await page.goto('/week6');
    await page.getByRole('button', { name: 'โหลดรายการ' }).click();
    await expect(page.getByRole('alert')).toHaveAttribute('data-error-kind', 'invalid-data');
    await expect(page.getByText('Bad row')).toHaveCount(0);
});
