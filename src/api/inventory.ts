import type { ApiResponse, Inventory, InventoryCreateRequest, InventoryUpdateRequest, InventoryHistory } from '../types';

const BASE = '/api/v1/admin/inventory';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchInventoryList(): Promise<Inventory[]> {
  const res = await fetch(BASE);
  const json = await safeJson<Inventory[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function createInventory(dto: InventoryCreateRequest): Promise<Inventory> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<Inventory>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateInventory(productId: number, dto: InventoryUpdateRequest): Promise<Inventory> {
  const res = await fetch(`${BASE}/product/${productId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<Inventory>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function fetchInOutHistory(): Promise<InventoryHistory[]> {
  const res = await fetch(`${BASE}/history/inout`);
  const json = await safeJson<InventoryHistory[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function fetchDisposalHistory(): Promise<InventoryHistory[]> {
  const res = await fetch(`${BASE}/history/disposal`);
  const json = await safeJson<InventoryHistory[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}
