import type { ApiResponse, Product, ProductRequest, ProductPage, ProductOption } from '../types';

const BASE = '/api/v1/admin/products';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchProducts(params: Record<string, string | number> = {}): Promise<ProductPage> {
  const qs = new URLSearchParams(
    Object.entries(params)
      .filter(([, v]) => v !== '' && v !== null && v !== undefined)
      .map(([k, v]) => [k, String(v)])
  ).toString();
  const res = await fetch(`${BASE}${qs ? '?' + qs : ''}`);
  const json = await safeJson<ProductPage>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function fetchProduct(id: number): Promise<Product> {
  const res = await fetch(`${BASE}/${id}`);
  const json = await safeJson<Product>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function createProduct(dto: ProductRequest): Promise<string> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateProduct(id: number, dto: ProductRequest): Promise<string> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function deleteProduct(id: number): Promise<string> {
  const res = await fetch(`${BASE}/${id}`, { method: 'DELETE' });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function restoreProduct(id: number): Promise<string> {
  const res = await fetch(`${BASE}/${id}/restore`, { method: 'PATCH' });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function fetchProductOptions(productId: number): Promise<ProductOption[]> {
  const res = await fetch(`/api/v1/admin/products/options/product/${productId}`);
  const json = await safeJson<ProductOption[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}
