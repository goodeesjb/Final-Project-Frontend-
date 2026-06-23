import type { ApiResponse, Category, CategoryCreateRequest, CategoryUpdateRequest } from '../types';

const BASE = '/api/v1/categories';
const ADMIN_BASE = '/api/v1/admin/categories';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchCategoryTreeAdmin(): Promise<Category[]> {
  const res = await fetch(ADMIN_BASE);
  const json = await safeJson<Category[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function createCategory(dto: CategoryCreateRequest): Promise<string> {
  const res = await fetch(ADMIN_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateCategory(categoryCode: number, dto: CategoryUpdateRequest): Promise<string> {
  const res = await fetch(`${ADMIN_BASE}/${categoryCode}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function deleteCategory(categoryCode: number): Promise<void> {
  const res = await fetch(`${ADMIN_BASE}/${categoryCode}`, { method: 'DELETE' });
  const text = await res.text();
  if (!text.trim()) return;
  const json: ApiResponse<string> = JSON.parse(text);
  if (!json.success) throw new Error(json.error?.message);
}
