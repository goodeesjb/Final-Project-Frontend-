import type { ApiResponse } from '../types';

const BASE = '/api/v1/admin/release/test-simulate';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export interface DecreaseStockSimRequest {
  productId?: number;
  productOptionId?: number;
  quantity: number;
  orderNo?: string;
}

// ⚠️ 임시 출고 시뮬레이션 API 호출
export async function simulateDecreaseStock(params: DecreaseStockSimRequest): Promise<string> {
  const query = new URLSearchParams();
  if (params.productId) query.append('productId', String(params.productId));
  if (params.productOptionId) query.append('productOptionId', String(params.productOptionId));
  query.append('quantity', String(params.quantity));
  if (params.orderNo) query.append('orderNo', params.orderNo);

  const res = await fetch(`${BASE}?${query.toString()}`, {
    method: 'POST',
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}
