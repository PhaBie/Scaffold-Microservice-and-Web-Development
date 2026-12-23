<script lang="ts">
	import {
		WEEK8_MOCK_CATALOG,
		isValidQuantity,
		type OrderRequestPayload,
		type OrderSuccessResponse
	} from '../../lib/week8/mockCatalog';

	type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

	let productId = $state<string>(WEEK8_MOCK_CATALOG[0]?.productId ?? 'notebook');
	let quantityInput = $state<string>('2');
	let status = $state<FormStatus>('idle');
	let statusMessage = $state<string>('');
	let errorMessage = $state<string>('');
	let orderSummary = $state<OrderSuccessResponse | null>(null);
	let submitCount = $state<number>(0);
	let requestCount = $state<number>(0);

	function parseQuantity(raw: unknown): number {
		if (typeof raw === 'number') {
			return Number.isFinite(raw) ? raw : Number.NaN;
		}
		if (typeof raw !== 'string') return Number.NaN;
		const trimmed = raw.trim();
		if (!trimmed || !/^-?\d+(\.\d+)?$/.test(trimmed)) return Number.NaN;
		return Number(trimmed);
	}

	function validateClientInput(): { ok: true; quantity: number } | { ok: false; message: string } {
		if (!productId.trim()) {
			return { ok: false, message: 'กรุณาเลือกสินค้า' };
		}
		const qty = parseQuantity(quantityInput);
		if (!isValidQuantity(qty)) {
			return { ok: false, message: 'กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99' };
		}
		return { ok: true, quantity: qty };
	}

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

	async function submitOrder(payload: OrderRequestPayload): Promise<void> {
		requestCount += 1;
		status = 'submitting';
		statusMessage = 'กำลังส่งคำสั่งซื้อ...';
		errorMessage = '';
		orderSummary = null;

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
				orderSummary = rawData;
				status = 'success';
				statusMessage = `สั่งซื้อสำเร็จ: ${rawData.productName} ${rawData.quantity} ชิ้น รวม ${rawData.totalPrice} สตางค์`;
				return;
			}

			const serverError = getErrorMessage(rawData);

			if (response.status === 422) {
				status = 'error';
				errorMessage = serverError || 'กรุณาตรวจสอบสินค้าและจำนวน';
				statusMessage = '';
				return;
			}

			if (response.status >= 500) {
				status = 'error';
				errorMessage = 'เกิดข้อผิดพลาดของระบบ (500) ข้อมูลที่กรอกถูกเก็บไว้ สามารถลองใหม่อีกครั้ง';
				statusMessage = '';
				return;
			}

			status = 'error';
			errorMessage = serverError || `เกิดข้อผิดพลาด (${response.status}) กรุณาลองใหม่อีกครั้ง`;
			statusMessage = '';
		} catch {
			status = 'error';
			errorMessage = 'ไม่สามารถเชื่อมต่อเครือข่ายได้ (network error) ข้อมูลที่กรอกถูกเก็บไว้ กรุณาลองใหม่';
			statusMessage = '';
		}
	}

	async function handleSubmit(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		submitCount += 1;

		const check = validateClientInput();
		if (!check.ok) {
			status = 'error';
			errorMessage = check.message;
			statusMessage = '';
			orderSummary = null;
			return;
		}

		await submitOrder({
			productId,
			quantity: check.quantity
		});
	}

	async function handleRetry(): Promise<void> {
		submitCount += 1;

		const check = validateClientInput();
		if (!check.ok) {
			status = 'error';
			errorMessage = check.message;
			statusMessage = '';
			orderSummary = null;
			return;
		}
		await submitOrder({ productId, quantity: check.quantity });
	}
</script>

<main class="week8-order">
	<h1>สั่งซื้อสินค้าจำลอง (Week 8)</h1>

	<form onsubmit={handleSubmit} novalidate>
		<div class="field">
			<label for="week8-product">สินค้า</label>
			<select
				id="week8-product"
				name="productId"
				bind:value={productId}
				disabled={status === 'submitting'}
			>
				{#each WEEK8_MOCK_CATALOG as item (item.productId)}
					<option value={item.productId}>
						{item.name}{item.available ? '' : ' (ไม่พร้อมจำหน่าย)'}
					</option>
				{/each}
			</select>
		</div>

		<div class="field">
			<label for="week8-quantity">จำนวน</label>
			<input
				id="week8-quantity"
				name="quantity"
				type="number"
				min="1"
				max="99"
				step="1"
				bind:value={quantityInput}
				disabled={status === 'submitting'}
			/>
		</div>

		<button type="submit" disabled={status === 'submitting'}>
			{status === 'submitting' ? 'กำลังส่งคำสั่งซื้อ...' : 'สั่งซื้อ'}
		</button>
	</form>

	<p class="meta">
		สถานะปัจจุบัน: {status} | กดส่งทั้งหมด: {submitCount} | ส่ง request จริง: {requestCount}
	</p>

	<div class="live-status" role="status" aria-live="polite">
		{#if status === 'submitting'}
			<p>{statusMessage}</p>
		{:else if status === 'success' && orderSummary}
			<section aria-label="สรุปคำสั่งซื้อ">
				<h2>สรุปคำสั่งซื้อ</h2>
				<p>{statusMessage}</p>
				<dl>
					<dt>เลขคำสั่งซื้อ</dt>
					<dd>{orderSummary.orderId}</dd>
					<dt>สถานะ</dt>
					<dd>{orderSummary.status}</dd>
					<dt>รายละเอียดสินค้า</dt>
					<dd>{orderSummary.productName} ({orderSummary.productId})</dd>
					<dt>ราคาต่อหน่วย</dt>
					<dd>{orderSummary.unitPrice} สตางค์</dd>
					<dt>จำนวน</dt>
					<dd>{orderSummary.quantity}</dd>
					<dt>ยอดรวม</dt>
					<dd>{orderSummary.totalPrice} สตางค์</dd>
				</dl>
			</section>
		{/if}
	</div>

	{#if status === 'error' && errorMessage}
		<div class="live-error" role="alert" aria-live="assertive">
			<p>{errorMessage}</p>
			<button type="button" onclick={handleRetry}>ลองใหม่</button>
		</div>
	{/if}
</main>