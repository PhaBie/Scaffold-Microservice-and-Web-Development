import type { OrderRequestPayload, OrderSuccessResponse } from '../week8/mockCatalog';

export type SubmitOrderResult =
	| { ok: true; order: OrderSuccessResponse }
	| { ok: false; kind: 'http'; status: number; message: string }
	| { ok: false; kind: 'network'; message: string };

function isOrderSuccessResponse(value: unknown): value is OrderSuccessResponse {
	if (typeof value !== 'object' || value === null) return false;
	const v = value as Record<string, unknown>;
	return (
		typeof v.orderId === 'string' &&
		v.status === 'created' &&
		typeof v.productId === 'string' &&
		typeof v.productName === 'string' &&
		typeof v.unitPrice === 'number' &&
		typeof v.quantity === 'number' &&
		typeof v.totalPrice === 'number'
	);
}

function getErrorMessage(value: unknown): string | undefined {
	if (typeof value !== 'object' || value === null) return undefined;
	const error = (value as Record<string, unknown>).error;
	return typeof error === 'string' ? error : undefined;
}

/**
 * Submit an order payload to the Week 8 mock endpoint and classify HTTP vs network errors.
 */
export async function submitOrderRequest(
	payload: OrderRequestPayload
): Promise<SubmitOrderResult> {
	try {
		const response = await fetch('/api/week8/orders', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({
				productId: payload.productId,
				quantity: payload.quantity
			})
		});

		const rawData: unknown = await response.json().catch(() => null);

		if (response.status === 201 && isOrderSuccessResponse(rawData)) {
			return { ok: true, order: rawData };
		}

		const serverError = getErrorMessage(rawData);

		if (response.status === 422) {
			return {
				ok: false,
				kind: 'http',
				status: response.status,
				message: serverError || 'กรุณาตรวจสอบสินค้าและจำนวน'
			};
		}

		if (response.status >= 500) {
			return {
				ok: false,
				kind: 'http',
				status: response.status,
				message: 'เกิดข้อผิดพลาดของระบบ (500) ข้อมูลที่กรอกถูกเก็บไว้ สามารถลองใหม่อีกครั้ง'
			};
		}

		return {
			ok: false,
			kind: 'http',
			status: response.status,
			message: serverError || `เกิดข้อผิดพลาด (${response.status}) กรุณาลองใหม่อีกครั้ง`
		};
	} catch {
		return {
			ok: false,
			kind: 'network',
			message: 'ไม่สามารถเชื่อมต่อเครือข่ายได้ (network error) ข้อมูลที่กรอกถูกเก็บไว้ กรุณาลองใหม่'
		};
	}
}
