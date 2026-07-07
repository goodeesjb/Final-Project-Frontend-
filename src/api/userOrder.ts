import type { ApiResponse, OrderHistoryDto, OrderDetailDto } from '../types';

const BASE = 'https://api.justmkt.shop/api/v1/user/orders';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchOrderHistory(loginId: string): Promise<OrderHistoryDto[]> {
  const res = await fetch(`${BASE}?loginId=${encodeURIComponent(loginId)}`);
  const json = await safeJson<OrderHistoryDto[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function fetchOrderDetail(paymentGroupNo: string): Promise<OrderDetailDto[]> {
  const res = await fetch(`${BASE}/${paymentGroupNo}`);
  const json = await safeJson<OrderDetailDto[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}
