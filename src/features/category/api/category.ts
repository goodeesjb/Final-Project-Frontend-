import { apiClient } from '../../../core/api/client';
import type { Category, CategoryCreateRequest, CategoryUpdateRequest } from '../../../types';

const BASE = '/api/v1/admin/categories';

export async function fetchCategoryList(): Promise<Category[]> {
  return apiClient.get<any, Category[]>(BASE);
}

export async function fetchCategoryTreeAdmin(): Promise<Category[]> {
  return apiClient.get<any, Category[]>(BASE);
}

export async function updateCategorySortOrders(sortItems: Array<{ categoryCode: number; sortOrder: number }>): Promise<string> {
  return apiClient.patch<any, string>(`${BASE}/sort`, { sortItems });
}

export async function createCategory(dto: CategoryCreateRequest): Promise<string> {
  return apiClient.post<any, string>(BASE, dto);
}

export async function updateCategory(code: number, dto: CategoryUpdateRequest): Promise<string> {
  return apiClient.put<any, string>(`${BASE}/${code}`, dto);
}

export async function deleteCategory(code: number): Promise<void> {
  return apiClient.delete<any, void>(`${BASE}/${code}`);
}

export async function restoreCategory(code: number): Promise<string> {
  return apiClient.patch<any, string>(`${BASE}/${code}/restore`);
}

export async function fetchCategoryTreeUser(): Promise<Category[]> {
  return apiClient.get<any, Category[]>('/api/v1/categories');
}
