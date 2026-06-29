import type { ApiResponse, Category, CategoryCreateRequest, CategoryUpdateRequest } from '../types';

const BASE = '/api/v1/admin/categories';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchCategoryList(): Promise<Category[]> {
  const res = await fetch(BASE);
  const json = await safeJson<Category[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateCategorySortOrders(sortItems: Array<{ categoryCode: number; sortOrder: number }>): Promise<string> {
  const res = await fetch(`${BASE}/sort`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sortItems }),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function createCategory(dto: CategoryCreateRequest): Promise<string> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateCategory(code: number, dto: CategoryUpdateRequest): Promise<string> {
  const res = await fetch(`${BASE}/${code}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function deleteCategory(code: number): Promise<void> {
  const res = await fetch(`${BASE}/${code}`, {
    method: 'DELETE',
  });
  const json = await safeJson<void>(res);
  if (!json.success) throw new Error(json.error?.message);
}

export async function restoreCategory(code: number): Promise<string> {
  const res = await fetch(`${BASE}/${code}/restore`, {
    method: 'PATCH',
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

