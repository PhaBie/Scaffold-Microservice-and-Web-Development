import { json, type RequestHandler } from '@sveltejs/kit';
import {
	findMockProduct,
	isValidQuantity,
	type OrderSuccessResponse,
	type OrderValidationErrorResponse
} from '../../../../lib/week8/mockCatalog';

let mockOrderSequence = 1000;

export const POST: RequestHandler = async ({ request }) => {
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		const errorBody: OrderValidationErrorResponse = {
			error: 'กรุณาตรวจสอบสินค้าและจำนวน',
			code: 'INVALID_PAYLOAD'
		};
		return json(errorBody, { status: 422 });
	}

	if (typeof body !== 'object' || body === null) {
		const errorBody: OrderValidationErrorResponse = {
			error: 'กรุณาตรวจสอบสินค้าและจำนวน',
			code: 'INVALID_PAYLOAD'
		};
		return json(errorBody, { status: 422 });
	}

	const raw = body as Record<string, unknown>;
	const productId = typeof raw.productId === 'string' ? raw.productId.trim() : '';
	const quantity = raw.quantity;

	if (!productId) {
		const errorBody: OrderValidationErrorResponse = {
			error: 'กรุณาตรวจสอบสินค้าและจำนวน',
			code: 'INVALID_PAYLOAD'
		};
		return json(errorBody, { status: 422 });
	}

	const product = findMockProduct(productId);
	if (!product) {
		const errorBody: OrderValidationErrorResponse = {
			error: 'กรุณาตรวจสอบสินค้าและจำนวน',
			code: 'PRODUCT_NOT_FOUND'
		};
		return json(errorBody, { status: 422 });
	}

	if (!product.available) {
		const errorBody: OrderValidationErrorResponse = {
			error: 'สินค้าหมดหรือไม่พร้อมจำหน่าย กรุณาเลือกสินค้าอื่น',
			code: 'PRODUCT_UNAVAILABLE'
		};
		return json(errorBody, { status: 422 });
	}

	if (!isValidQuantity(quantity)) {
		const errorBody: OrderValidationErrorResponse = {
			error: 'กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99',
			code: 'INVALID_QUANTITY'
		};
		return json(errorBody, { status: 422 });
	}

	mockOrderSequence += 1;
	const responseBody: OrderSuccessResponse = {
		orderId: `W8-${mockOrderSequence}`,
		status: 'created',
		productId: product.productId,
		productName: product.name,
		unitPrice: product.unitPrice,
		quantity,
		totalPrice: product.unitPrice * quantity
	};

	return json(responseBody, { status: 201 });
};