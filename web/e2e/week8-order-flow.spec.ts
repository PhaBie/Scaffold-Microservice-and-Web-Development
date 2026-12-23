import { test, expect, type Page } from '@playwright/test';

function trackOrderRequests(page: Page) {
	const requests: Array<{ productId?: unknown; quantity?: unknown }> = [];
	page.on('request', (request) => {
		if (
			request.method() === 'POST' &&
			new URL(request.url()).pathname === '/api/week8/orders'
		) {
			try {
				requests.push(request.postDataJSON() as { productId?: unknown; quantity?: unknown });
			} catch {
				requests.push({});
			}
		}
	});
	return requests;
}

test.describe('Week 8 order flow', () => {
	test('submits valid lower boundary quantity (1) and renders order summary', async ({ page }) => {
		const requests = trackOrderRequests(page);

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('1');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(
			page.getByText('สั่งซื้อสำเร็จ: สมุด 1 ชิ้น รวม 12900 สตางค์')
		).toBeVisible();
		const summary = page.getByRole('region', { name: 'สรุปคำสั่งซื้อ' });
		await expect(summary).toBeVisible();
		await expect(summary).toContainText('สมุด (notebook)');
		await expect(summary).toContainText('12900 สตางค์');

		expect(requests).toEqual([{ productId: 'notebook', quantity: 1 }]);
	});

	test('submits valid normal quantity (2) and renders total price from response', async ({
		page
	}) => {
		const requests = trackOrderRequests(page);

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('2');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(
			page.getByText('สั่งซื้อสำเร็จ: สมุด 2 ชิ้น รวม 25800 สตางค์')
		).toBeVisible();
		const summary = page.getByRole('region', { name: 'สรุปคำสั่งซื้อ' });
		await expect(summary).toContainText('25800 สตางค์');

		expect(requests).toEqual([{ productId: 'notebook', quantity: 2 }]);
	});

	test('submits valid upper boundary quantity (99) and renders order summary', async ({ page }) => {
		const requests = trackOrderRequests(page);

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('99');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(
			page.getByText('สั่งซื้อสำเร็จ: สมุด 99 ชิ้น รวม 1277100 สตางค์')
		).toBeVisible();

		expect(requests).toEqual([{ productId: 'notebook', quantity: 99 }]);
	});

	test('rejects blank quantity before sending', async ({ page }) => {
		const requests = trackOrderRequests(page);

		await page.goto('/week8');
		await page.getByLabel('จำนวน').fill('');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText('กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99');
		expect(requests).toHaveLength(0);
	});

	test('rejects quantity zero before sending', async ({ page }) => {
		const requests = trackOrderRequests(page);

		await page.goto('/week8');
		await page.getByLabel('จำนวน').fill('0');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText('กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99');
		await expect(page.getByRole('region', { name: 'สรุปคำสั่งซื้อ' })).toHaveCount(0);
		expect(requests).toHaveLength(0);
	});

	test('rejects quantity over 99 (100) before sending', async ({ page }) => {
		const requests = trackOrderRequests(page);

		await page.goto('/week8');
		await page.getByLabel('จำนวน').fill('100');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText('กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99');
		expect(requests).toHaveLength(0);
	});

	test('rejects non-integer quantity (1.5) before sending', async ({ page }) => {
		const requests = trackOrderRequests(page);

		await page.goto('/week8');
		await page.getByLabel('จำนวน').fill('1.5');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText('กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99');
		expect(requests).toHaveLength(0);
	});

	test('shows 422 error for unavailable product and preserves form values', async ({ page }) => {
		const requests = trackOrderRequests(page);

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

		expect(requests).toEqual([{ productId: 'pen', quantity: 2 }]);
	});

	test('handles 500 server error, preserves input, and succeeds on retry', async ({ page }) => {
		const requests = trackOrderRequests(page);
		let attempt = 0;

		await page.route('**/api/week8/orders', async (route) => {
			attempt += 1;
			if (attempt === 1) {
				await route.fulfill({
					status: 500,
					contentType: 'application/json',
					body: JSON.stringify({ error: 'Internal Server Error' })
				});
				return;
			}
			await route.continue();
		});

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('2');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText('เกิดข้อผิดพลาดของระบบ (500)');
		await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
		await expect(page.getByLabel('จำนวน')).toHaveValue('2');

		await page.getByRole('button', { name: 'ลองใหม่' }).click();
		await expect(
			page.getByText('สั่งซื้อสำเร็จ: สมุด 2 ชิ้น รวม 25800 สตางค์')
		).toBeVisible();

		expect(requests).toHaveLength(2);
	});

	test('handles network error, preserves input, and succeeds on retry', async ({ page }) => {
		const requests = trackOrderRequests(page);
		let attempt = 0;

		await page.route('**/api/week8/orders', async (route) => {
			attempt += 1;
			if (attempt === 1) {
				await route.abort('failed');
				return;
			}
			await route.continue();
		});

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('2');
		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();

		await expect(page.getByRole('alert')).toContainText('ไม่สามารถเชื่อมต่อเครือข่ายได้');
		await expect(page.getByLabel('สินค้า')).toHaveValue('notebook');
		await expect(page.getByLabel('จำนวน')).toHaveValue('2');

		await page.getByRole('button', { name: 'ลองใหม่' }).click();
		await expect(
			page.getByText('สั่งซื้อสำเร็จ: สมุด 2 ชิ้น รวม 25800 สตางค์')
		).toBeVisible();

		expect(requests).toHaveLength(2);
	});

	test('returns 422 when sending invalid payload directly to endpoint', async ({ request }) => {
		const invalidQtyRes = await request.post('/api/week8/orders', {
			data: { productId: 'notebook', quantity: 0 }
		});
		expect(invalidQtyRes.status()).toBe(422);
		const invalidQtyBody = (await invalidQtyRes.json()) as { code?: string };
		expect(invalidQtyBody.code).toBe('INVALID_QUANTITY');

		const unknownProductRes = await request.post('/api/week8/orders', {
			data: { productId: 'unknown-item', quantity: 2 }
		});
		expect(unknownProductRes.status()).toBe(422);
		const unknownProductBody = (await unknownProductRes.json()) as { code?: string };
		expect(unknownProductBody.code).toBe('PRODUCT_NOT_FOUND');

		const unavailableRes = await request.post('/api/week8/orders', {
			data: { productId: 'pen', quantity: 2 }
		});
		expect(unavailableRes.status()).toBe(422);
		const unavailableBody = (await unavailableRes.json()) as { code?: string };
		expect(unavailableBody.code).toBe('PRODUCT_UNAVAILABLE');
	});

	test('disables submit button while request is in flight and prevents duplicate submit', async ({
		page
	}) => {
		const requests = trackOrderRequests(page);
		let releaseRequest!: () => void;
		const requestGate = new Promise<void>((resolve) => {
			releaseRequest = resolve;
		});

		await page.route('**/api/week8/orders', async (route) => {
			await requestGate;
			await route.continue();
		});

		await page.goto('/week8');
		await page.getByLabel('สินค้า').selectOption('notebook');
		await page.getByLabel('จำนวน').fill('2');

		await page.getByRole('button', { name: 'สั่งซื้อ' }).click();
		const submittingButton = page.getByRole('button', { name: 'กำลังส่งคำสั่งซื้อ...' });
		await expect(submittingButton).toBeDisabled();
		await expect(page.getByRole('status')).toContainText('กำลังส่งคำสั่งซื้อ...');

		// Attempt to click again while in flight; disabled button must not trigger a second request
		await submittingButton.click({ force: true });
		expect(requests).toHaveLength(1);

		releaseRequest();
		await expect(
			page.getByText('สั่งซื้อสำเร็จ: สมุด 2 ชิ้น รวม 25800 สตางค์')
		).toBeVisible();
		await expect(page.getByRole('button', { name: 'สั่งซื้อ' })).toBeEnabled();
		expect(requests).toHaveLength(1);
	});
});