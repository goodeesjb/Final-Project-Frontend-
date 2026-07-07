import { apiClient } from '../../../core/api/client';
import type { Inventory, InventoryCreateRequest, InventoryUpdateRequest, InventoryHistory, InventoryPage } from '../../../types';

const BASE = '/api/v1/admin/inventory';

export async function fetchInventoryList(): Promise<Inventory[]> {
  return apiClient.get<any, Inventory[]>(BASE);
}

// 옵션별 재고 조회
export async function fetchInventoriesByOption(
  productOptionId: number,
  params?: { page?: number; size?: number; status?: string }
): Promise<InventoryPage> {
  return apiClient.get<any, InventoryPage>(`${BASE}/option/${productOptionId}`, { params });
}

export async function createInventory(dto: InventoryCreateRequest): Promise<Inventory> {
  return apiClient.post<any, Inventory>(BASE, dto);
}

// 기존 1:1 상품 기준 수정 API
export async function updateInventory(productId: number, dto: InventoryUpdateRequest): Promise<Inventory> {
  return apiClient.patch<any, Inventory>(`${BASE}/product/${productId}`, dto);
}

// 특정 재고 배치 ID 기준 수정 API
export async function updateInventoryBatch(inventoryId: number, dto: InventoryUpdateRequest): Promise<Inventory> {
  return apiClient.patch<any, Inventory>(`${BASE}/${inventoryId}`, dto);
}

export async function fetchInOutHistory(): Promise<InventoryHistory[]> {
  return apiClient.get<any, InventoryHistory[]>(`${BASE}/history/inout`);
}

export async function fetchDisposalHistory(): Promise<InventoryHistory[]> {
  return apiClient.get<any, InventoryHistory[]>(`${BASE}/history/disposal`);
}

// 재고별 전체 이력 조회
export async function fetchHistoryByInventory(inventoryId: number): Promise<InventoryHistory[]> {
  return apiClient.get<any, InventoryHistory[]>(`${BASE}/${inventoryId}/history`);
}

// 재고 이체 API
export interface InventoryTransferRequest {
  sourceInventoryId: number;
  targetProductOptionId: number;
  transferQuantity: number;
  note: string;
}

export async function transferInventory(dto: InventoryTransferRequest): Promise<void> {
  return apiClient.post<any, void>(`${BASE}/transfer`, dto);
}
