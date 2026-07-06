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

// 옵션별 재고 조회
export async function fetchInventoriesByOption(productOptionId: number): Promise<Inventory[]> {
  const res = await fetch(`${BASE}/option/${productOptionId}`);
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

// 기존 1:1 상품 기준 수정 API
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

// 특정 재고 배치 ID 기준 수정 API
export async function updateInventoryBatch(inventoryId: number, dto: InventoryUpdateRequest): Promise<Inventory> {
  const res = await fetch(`${BASE}/${inventoryId}`, {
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

// 재고별 전체 이력 조회
export async function fetchHistoryByInventory(inventoryId: number): Promise<InventoryHistory[]> {
  const res = await fetch(`${BASE}/${inventoryId}/history`);
  const json = await safeJson<InventoryHistory[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

// 재고 이체 API
export interface InventoryTransferRequest {
  sourceInventoryId: number;
  targetProductOptionId: number;
  transferQuantity: number;
  note: string;
}

export async function transferInventory(dto: InventoryTransferRequest): Promise<void> {
  const res = await fetch(`${BASE}/transfer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}
