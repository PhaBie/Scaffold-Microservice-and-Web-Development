export interface MockProduct {
	productId: string;
	name: string;
	unitPrice: number;
	available: boolean;
}

export interface OrderRequestPayload {
	productId: string;
	quantity: number;
}

export interface OrderSuccessResponse {
	orderId: string;
	status: 'created';
	productId: string;
	productName: string;
	unitPrice: number;
	quantity: number;
	totalPrice: number;
}

export interface OrderValidationErrorResponse {
	error: string;
	code: 'INVALID_PAYLOAD' | 'PRODUCT_NOT_FOUND' | 'PRODUCT_UNAVAILABLE' | 'INVALID_QUANTITY';
}

export const WEEK8_MOCK_CATALOG: readonly MockProduct[] = [
	{ productId: 'notebook', name: 'สมุด', unitPrice: 12900, available: true },
	{ productId: 'pen', name: 'ปากกา', unitPrice: 2500, available: false }
] as const;

export function findMockProduct(productId: string): MockProduct | undefined {
	return WEEK8_MOCK_CATALOG.find((item) => item.productId === productId);
}

export function isValidQuantity(quantity: unknown): quantity is number {
	return typeof quantity === 'number' && Number.isInteger(quantity) && quantity >= 1 && quantity <= 99;
}