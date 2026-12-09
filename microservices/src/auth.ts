import { Elysia } from 'elysia';

export type Role = 'buyer' | 'admin';

export interface AuthUser {
  id: string;
  role: Role;
}

// Session จำลองสำหรับฝึก (ห้ามใช้กับระบบจริง)
const DEMO_SESSIONS: Record<string, AuthUser> = {
  'week7-test-buyer': { id: 'buyer-01', role: 'buyer' },
  'week7-test-admin': { id: 'admin-01', role: 'admin' },
};

const DEMO_PRODUCTS = [
    { id: 'notebook', name: 'สมุดบันทึก', priceSatang: 12900, available: true },
    { id: 'pen', name: 'ปากกาสีน้ำเงิน', priceSatang: 2500, available: false },
];

export const authPlugin = new Elysia({ name: 'week7-auth' })
  // อ่าน cookie แล้วแนบ currentUser เข้าไปใน context
  .derive(({ cookie }) => {
    const sessionId = cookie?.session?.value as string | undefined;
    const currentUser = sessionId ? DEMO_SESSIONS[sessionId] ?? null : null;
    return { currentUser };
  })
  // Endpoint 1: ดูรายการ resources (ต้อง login: buyer และ admin เข้าได้)
  .get('/api/v1/week7/demo/product', ({ currentUser, set }) => {
    if (!currentUser) {
      set.status = 401;
      return { error: { code: 'UNAUTHENTICATED' } };
    }

    return { data: DEMO_PRODUCTS };
  })
  // Endpoint 2: ตรวจสิทธิ์ admin audit (ต้องเป็น admin เท่านั้น)
  .get('/api/v1/week7/demo/admin/audit', ({ currentUser, set }) => {
    if (!currentUser) {
      set.status = 401;
      return { error: { code: 'UNAUTHENTICATED' } };
    }

    if (currentUser.role !== 'admin') {
      set.status = 403;
      return { error: { code: 'FORBIDDEN' } };
    }

    return { data: { allowed: true } };
  });