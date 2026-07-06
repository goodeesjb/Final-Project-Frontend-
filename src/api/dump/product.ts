import type { ApiResponse, Product, ProductRequest, ProductPage } from '../types';

const BASE = '/api/v1/admin/products';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

// 상품 목록 및 검색 조회
export async function fetchProductList(params: any): Promise<ProductPage> {
  const query = new URLSearchParams();
  Object.keys(params).forEach(key => {
    if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
      query.append(key, String(params[key]));
    }
  });
  const res = await fetch(`${BASE}?${query.toString()}`);
  const json = await safeJson<ProductPage>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

// 상품 상세 조회
export async function fetchProductDetail(id: number): Promise<Product> {
  const res = await fetch(`${BASE}/${id}`);
  const json = await safeJson<Product>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

// 상품 등록 (Multipart Form Data)
export async function createProduct(dto: any, file?: File, detailFiles?: File[]): Promise<string> {
  const formData = new FormData();
  formData.append('dto', new Blob([JSON.stringify(dto)], { type: 'application/json' }));
  if (file) {
    formData.append('thumbnail', file);
  }
  if (detailFiles && detailFiles.length > 0) {
    detailFiles.forEach(f => {
      formData.append('detailImages', f);
    });
  }

  const res = await fetch(BASE, {
    method: 'POST',
    body: formData,
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

// 상품 수정 (Multipart Form Data)
export async function updateProduct(id: number, dto: any, file?: File, detailFiles?: File[]): Promise<string> {
  const formData = new FormData();
  formData.append('dto', new Blob([JSON.stringify(dto)], { type: 'application/json' }));
  if (file) {
    formData.append('thumbnail', file);
  }
  if (detailFiles && detailFiles.length > 0) {
    detailFiles.forEach(f => {
      formData.append('detailImages', f);
    });
  }

  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    body: formData,
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

// 상품 삭제
export async function deleteProduct(id: number): Promise<void> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'DELETE',
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}

// 상품 복구
export async function restoreProduct(id: number): Promise<string> {
  const res = await fetch(`${BASE}/${id}/restore`, {
    method: 'PATCH',
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

// --- 상품 옵션 API 연동 ---
const OPTION_BASE = '/api/v1/admin/products/options';

export interface ProductOption {
  productOptionId: number;
  productId: number;
  optionName: string;
  additionalPrice: number;
  isPromotion: boolean;
  optionStock: number;
  isDeleted?: boolean;
  skuCode: string;
}

export async function fetchOptionsByProductId(productId: number, includeDeleted = false): Promise<ProductOption[]> {
  const res = await fetch(`${OPTION_BASE}/product/${productId}?includeDeleted=${includeDeleted}`);
  const json = await safeJson<ProductOption[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function createProductOption(dto: { productId: number; optionName: string; additionalPrice?: number; isPromotion?: boolean }): Promise<ProductOption> {
  const res = await fetch(OPTION_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<ProductOption>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateProductOption(productOptionId: number, dto: { optionName: string; additionalPrice: number; isPromotion?: boolean }): Promise<void> {
  const res = await fetch(`${OPTION_BASE}/${productOptionId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}

export async function deleteProductOption(productOptionId: number): Promise<void> {
  const res = await fetch(`${OPTION_BASE}/${productOptionId}`, {
    method: 'DELETE',
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}

export async function restoreProductOption(productOptionId: number): Promise<void> {
  const res = await fetch(`${OPTION_BASE}/${productOptionId}/restore`, {
    method: 'PATCH',
  });
  const json = await safeJson<null>(res);
  if (!json.success) throw new Error(json.error?.message);
}
