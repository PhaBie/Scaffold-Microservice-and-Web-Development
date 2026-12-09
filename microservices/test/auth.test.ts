import { expect, test } from 'bun:test';
import { authPlugin } from '../src/auth';

function request(path: string, cookie?: string) {
  const headers: Record<string, string> = {};
  if (cookie) {
    headers.cookie = cookie;
  }

  return authPlugin.handle(
    new Request('http://localhost' + path, { headers })
  );
}

test('rejects a request without a session', async () => {
  const response = await request('/api/v1/week7/demo/product');
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({
    error: { code: 'UNAUTHENTICATED' }
  });
});

test('rejects an unknown session', async () => {
  const response = await request(
    '/api/v1/week7/demo/product',
    'session=unknown'
  );
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({
    error: { code: 'UNAUTHENTICATED' }
  });
});

test('allows buyer product access but denies admin audit', async () => {
  const cookie = 'session=week7-test-buyer';
  const product = await request('/api/v1/week7/demo/product', cookie);
  const audit = await request('/api/v1/week7/demo/admin/audit', cookie);

    expect(product.status).toBe(200);
    expect(await product.json()).toEqual({
        data: [
        { id: 'notebook', name: 'สมุดบันทึก', priceSatang: 12900, available: true },
        { id: 'pen', name: 'ปากกาสีน้ำเงิน', priceSatang: 2500, available: false },
        ],
    });

  expect(audit.status).toBe(403);
  expect(await audit.json()).toEqual({
    error: { code: 'FORBIDDEN' }
  });
});

test('allows the seeded admin session to access admin audit', async () => {
  const response = await request(
    '/api/v1/week7/demo/admin/audit',
    'session=week7-test-admin'
  );
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: { allowed: true } });
});