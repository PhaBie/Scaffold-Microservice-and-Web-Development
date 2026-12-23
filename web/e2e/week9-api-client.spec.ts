import { test, expect } from '@playwright/test';

test.describe('Week 9 API client separation', () => {
	test('201: sends only productId and quantity to /api/week8/orders and renders success summary', async ({
		page
	}) => {
		const capturedRequests: Array<{ pathname: string; method: string; body: Record<string, unknown> }> = [];

		await page.route('**/api/week8/orders', async (route) => {
			const request = route.request();
			capturedRequests.push({
				pathname: new URL(request.url()).pathname,
				method: request.method(),
				body: request.postDataJSON() as Record<string, unknown>
			});

			await route.fulfill({
				status: 201,
				contentType: 'application/json',
				body: JSON.stringify({
					orderId: 'W8-9001',
					status: 'created',
					productId: 'notebook',
					productName: 'สมุด',
					unitPrice: 12900,
					quantity: 2,
					totalPrice: 25800
				})
			});
		});

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('2');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByText('สั่งซื้อสำเร็จ: สมุด 2 ชิ้น รวม 25800 สตางค์')).toBeVisible();
		await expect(page.getByRole('region', { name: 'สรุปคำสั่งซื้อ' })).toContainText('W8-9001');

		expect(capturedRequests).toHaveLength(1);
		expect(capturedRequests[0]?.method).toBe('POST');
		expect(capturedRequests[0]?.pathname).toBe('/api/week8/orders');
		expect(Object.keys(capturedRequests[0]?.body ?? {}).sort()).toEqual(['productId', 'quantity']);
		expect(capturedRequests[0]?.body).toEqual({ productId: 'notebook', quantity: 2 });
	});

	test('422: displays HTTP validation error from mock and preserves form values', async ({ page }) => {
		const capturedBodies: Array<Record<string, unknown>> = [];

		await page.route('**/api/week8/orders', async (route) => {
			capturedBodies.push(route.request().postDataJSON() as Record<string, unknown>);
			await route.fulfill({
				status: 422,
				contentType: 'application/json',
				body: JSON.stringify({
					error: 'สินค้าหมดหรือไม่พร้อมจำหน่าย กรุณาเลือกสินค้าอื่น',
					code: 'PRODUCT_UNAVAILABLE'
				})
			});
		});

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('pen');
		await page.getByLabel('จำนวน').fill('2');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText(
			'สินค้าหมดหรือไม่พร้อมจำหน่าย กรุณาเลือกสินค้าอื่น'
		);
		await expect(page.getByLabel('สินค้า')).toHaveValue('pen');
		await expect(page.getByLabel('จำนวน')).toHaveValue('2');
		await expect(page.getByRole('region', { name: 'สรุปคำสั่งซื้อ' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'ลองใหม่' })).toBeVisible();

		expect(capturedBodies).toEqual([{ productId: 'pen', quantity: 2 }]);
	});

	test('500: displays server HTTP error, preserves form values, and allows retry', async ({ page }) => {
		await page.route('**/api/week8/orders', async (route) => {
			await route.fulfill({
				status: 500,
				contentType: 'application/json',
				body: JSON.stringify({ error: 'Internal Server Error' })
			});
		});

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('2');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText('เกิดข้อผิดพลาดของระบบ (500)');
		await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
		await expect(page.getByLabel('จำนวน')).toHaveValue('2');
		await expect(page.getByRole('button', { name: 'ลองใหม่' })).toBeVisible();
	});

	test('network error: aborts request and displays network error message', async ({ page }) => {
		await page.route('**/api/week8/orders', async (route) => {
			await route.abort('failed');
		});

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('2');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText('ไม่สามารถเชื่อมต่อเครือข่ายได้');
		await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
		await expect(page.getByLabel('จำนวน')).toHaveValue('2');
		await expect(page.getByRole('button', { name: 'ลองใหม่' })).toBeVisible();
	});

	test('client validation: rejects invalid quantity without sending POST request', async ({ page }) => {
		let requestCount = 0;

		await page.route('**/api/week8/orders', async (route) => {
			requestCount += 1;
			await route.abort('failed');
		});

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('0');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText('กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99');
		await expect(page.getByRole('region', { name: 'สรุปคำสั่งซื้อ' })).toHaveCount(0);
		expect(requestCount).toBe(0);
	});

	test('pending state: disables submit button while waiting for client response', async ({ page }) => {
		let releaseResponse!: () => void;
		const responseGate = new Promise<void>((resolve) => {
			releaseResponse = resolve;
		});

		await page.route('**/api/week8/orders', async (route) => {
			await responseGate;
			await route.fulfill({
				status: 201,
				contentType: 'application/json',
				body: JSON.stringify({
					orderId: 'W8-9002',
					status: 'created',
					productId: 'notebook',
					productName: 'สมุด',
					unitPrice: 12900,
					quantity: 1,
					totalPrice: 12900
				})
			});
		});

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('1');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		const pendingButton = page.getByRole('button', { name: 'กำลังส่งคำสั่งซื้อ...' });
		await expect(pendingButton).toBeDisabled();
		await expect(page.getByRole('status')).toContainText('กำลังส่งคำสั่งซื้อ...');

		releaseResponse();
		await expect(page.getByText('สั่งซื้อสำเร็จ: สมุด 1 ชิ้น รวม 12900 สตางค์')).toBeVisible();
		await expect(page.getByRole('button', { name: 'สั่งซื้อ' })).toBeEnabled();
	});
});
