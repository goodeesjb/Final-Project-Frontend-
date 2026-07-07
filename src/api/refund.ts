import type { ApiResponse, RefundListDto, RefundRequestDto } from '../types';

const BASE_ADMIN = 'https://api.justmkt.shop/api/v1/admin/refund';
const BASE_USER = 'https://api.justmkt.shop/api/v1/user/refund';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchRefundList(params: Record<string, string> = {}): Promise<RefundListDto[]> {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`${BASE_ADMIN}${qs ? '?' + qs : ''}`);
  const json = await safeJson<RefundListDto[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateRefundStatus(refundId: number, refundStatus: string): Promise<void> {
  const res = await fetch(`${BASE_ADMIN}/${refundId}/status?refundStatus=${encodeURIComponent(refundStatus)}`, {
    method: 'PATCH',
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}

export async function requestRefund(dto: RefundRequestDto): Promise<void> {
  const res = await fetch(BASE_USER, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}
