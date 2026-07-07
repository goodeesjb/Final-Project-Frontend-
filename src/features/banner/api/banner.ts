import type { ApiResponse, Banner, BannerRequest } from '../../../types';

const BASE = 'https://api.justmkt.shop/api/admin/banner';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchActiveBanners(): Promise<Banner[]> {
  try {
    const res = await fetch(`${BASE}/active`);
    const json = await safeJson<Banner[]>(res);
    return json.success ? json.data : [];
  } catch { return []; }
}

export async function fetchAllBanners(): Promise<Banner[]> {
  const res = await fetch(BASE);
  const json = await safeJson<Banner[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function createBanner(dto: BannerRequest): Promise<void> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<unknown>(res);
  if (!json.success) throw new Error(json.error?.message);
}

export async function updateBanner(id: number, dto: BannerRequest): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<unknown>(res);
  if (!json.success) throw new Error(json.error?.message);
}

export async function deleteBanner(id: number): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, { method: 'DELETE' });
  const text = await res.text();
  if (!text.trim()) return; // 204 No Content
  const json: ApiResponse<unknown> = JSON.parse(text);
  if (!json.success) throw new Error(json.error?.message);
}
