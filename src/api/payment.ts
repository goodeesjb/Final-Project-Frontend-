import type { ApiResponse, KakaoPayReadyRequest, KakaoPayReadyResponse } from '../types';

const BASE = 'https://api.justmkt.shop/api/v1/user/payment';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function paymentReady(dto: KakaoPayReadyRequest): Promise<KakaoPayReadyResponse> {
  const res = await fetch(`${BASE}/ready`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<KakaoPayReadyResponse>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function paymentCancel(paymentGroupNo: string): Promise<void> {
  const res = await fetch(`${BASE}/cancel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ paymentGroupNo }),
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}
