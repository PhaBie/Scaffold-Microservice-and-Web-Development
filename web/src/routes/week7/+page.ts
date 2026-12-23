import type { PageLoad } from './$types';
import { isResourceList, type Resource } from '../../lib/week7/resource';

type LoadResult =
  | { state: 'ready'; resources: Resource[]; message: '' }
  | { state: 'empty'; resources: []; message: '' }
  | { state: 'http-error'; resources: []; message: string }
  | { state: 'network-error'; resources: []; message: string }
  | { state: 'invalid-data'; resources: []; message: string };

export const load: PageLoad = async ({ fetch }): Promise<LoadResult> => {
  let response: Response;

  try {
    response = await fetch('/week7/resources.json');
  } catch {
    return {
      state: 'network-error',
      resources: [],
      message: 'โหลดข้อมูลตัวอย่างไม่สำเร็จ'
    };
  }

  if (!response.ok) {
    return {
      state: 'http-error',
      resources: [],
      message: `HTTP ${response.status}`
    };
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        state: 'invalid-data',
        resources: [],
        message: 'ข้อมูลตัวอย่างไม่ใช่ JSON ที่ถูกต้อง'
      };
    }

    return {
      state: 'network-error',
      resources: [],
      message: 'โหลดข้อมูลตัวอย่างไม่สำเร็จ'
    };
  }

  if (!isResourceList(payload)) {
    return {
      state: 'invalid-data',
      resources: [],
      message: 'ข้อมูลตัวอย่างไม่ตรงรูปแบบ'
    };
  }

  return payload.length === 0
    ? { state: 'empty', resources: [], message: '' }
    : { state: 'ready', resources: payload, message: '' };
};
