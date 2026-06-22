import type { ApiResponse, Vendor, VendorRequest } from '../types';

const BASE = '/api/v1/admin/vendors';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchVendors(): Promise<Vendor[]> {
  const res = await fetch(BASE);
  const json = await safeJson<Vendor[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function createVendor(dto: VendorRequest): Promise<string> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateVendor(id: number, dto: VendorRequest): Promise<string> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function deleteVendor(id: number): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, { method: 'DELETE' });
  const text = await res.text();
  if (!text.trim()) return;
  const json: ApiResponse<string> = JSON.parse(text);
  if (!json.success) throw new Error(json.error?.message);
}
