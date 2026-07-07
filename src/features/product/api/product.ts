import { apiClient } from '../../../core/api/client';
import type { Product, ProductPage } from '../../../types';

const BASE = '/api/v1/admin/products';

// 상품 목록 및 검색 조회
export async function fetchProductList(params: any): Promise<ProductPage> {
  return apiClient.get<any, ProductPage>(BASE, { params });
}

export async function fetchProducts(params: any): Promise<ProductPage> {
  return fetchProductList(params);
}

// 상품 상세 조회
export async function fetchProductDetail(id: number): Promise<ProductDetail> {
  return apiClient.get<any, ProductDetail>(`${BASE}/${id}`);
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
  return apiClient.post<any, string>(BASE, formData);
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
  return apiClient.put<any, string>(`${BASE}/${id}`, formData);
}

// 상품 삭제
export async function deleteProduct(id: number): Promise<void> {
  return apiClient.delete<any, void>(`${BASE}/${id}`);
}

// 상품 복구
export async function restoreProduct(id: number): Promise<string> {
  return apiClient.patch<any, string>(`${BASE}/${id}/restore`);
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
  safetyQuantity: number;
}

export interface ProductDetail {
  productId: number;
  productName: string;
  productPrice: number;
  productType: number;
  productThumbnail: string;
  productContent: string;
  categoryCode: number;
  categoryName: string;
  vendorId: number;
  vendorName: string;
  tags: string[];
  totalStock: number;
  options: ProductOption[];
  type: string;
  status: string;
}

export async function fetchOptionsByProductId(productId: number, includeDeleted = false): Promise<ProductOption[]> {
  return apiClient.get<any, ProductOption[]>(`${OPTION_BASE}/product/${productId}`, {
    params: { includeDeleted },
  });
}

export async function createProductOption(dto: { productId: number; optionName: string; additionalPrice?: number; isPromotion?: boolean; safetyQuantity?: number }): Promise<ProductOption> {
  return apiClient.post<any, ProductOption>(OPTION_BASE, dto);
}

export async function updateProductOption(productOptionId: number, dto: { optionName: string; additionalPrice: number; isPromotion?: boolean; safetyQuantity?: number }): Promise<void> {
  return apiClient.patch<any, void>(`${OPTION_BASE}/${productOptionId}`, dto);
}

export async function deleteProductOption(productOptionId: number): Promise<void> {
  return apiClient.delete<any, void>(`${OPTION_BASE}/${productOptionId}`);
}

export async function restoreProductOption(productOptionId: number): Promise<void> {
  return apiClient.patch<any, void>(`${OPTION_BASE}/${productOptionId}/restore`);
}
