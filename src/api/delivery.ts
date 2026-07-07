import type { ApiResponse } from '../types';

const BASE_ADMIN = 'https://api.justmkt.shop/api/v1/admin/delivery';
const BASE_USER = 'https://api.justmkt.shop/api/v1/user/delivery';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function updateDeliveryStatus(orderNo: string, deliveryStatus: string): Promise<void> {
  const res = await fetch(`${BASE_ADMIN}/${orderNo}/status?deliveryStatus=${encodeURIComponent(deliveryStatus)}`, {
    method: 'PATCH',
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}

export async function updateTrackingNo(orderNo: string, trackingNo: string): Promise<void> {
  const res = await fetch(`${BASE_ADMIN}/${orderNo}/tracking?trackingNo=${encodeURIComponent(trackingNo)}`, {
    method: 'PATCH',
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}

export async function fetchDelivery(orderNo: string): Promise<any> {
  const res = await fetch(`${BASE_USER}/${orderNo}`);
  const json = await safeJson<any>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}
