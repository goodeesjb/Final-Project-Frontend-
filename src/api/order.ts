import type { ApiResponse, OrderListDto, OrderReceiptDto } from '../types';

const BASE = 'https://api.justmkt.shop/api/v1/admin/orders';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchOrderList(params: Record<string, string> = {}): Promise<OrderListDto[]> {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE}${qs ? '?' + qs : ''}`);
  const json = await safeJson<OrderListDto[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function fetchOrderReceipt(paymentGroupNo: string): Promise<OrderReceiptDto[]> {
  const res = await fetch(`${BASE}/${paymentGroupNo}/receipt`);
  const json = await safeJson<OrderReceiptDto[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateOrderStatus(orderNo: string, orderStatus: string): Promise<void> {
  const res = await fetch(`${BASE}/${orderNo}/status?orderStatus=${encodeURIComponent(orderStatus)}`, {
    method: 'PATCH',
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}
