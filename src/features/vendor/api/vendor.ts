import { apiClient } from '../../../core/api/client';
import type { Vendor, VendorRequest } from '../../../types';

const BASE = '/api/v1/admin/vendors';

export async function fetchVendorList(status?: number): Promise<Vendor[]> {
  const url = status !== undefined ? `${BASE}?status=${status}` : BASE;
  return apiClient.get<any, Vendor[]>(url);
}

export async function fetchVendors(status?: number): Promise<Vendor[]> {
  return fetchVendorList(status);
}

export async function createVendor(dto: VendorRequest): Promise<string> {
  return apiClient.post<any, string>(BASE, dto);
}

export async function updateVendor(id: number, dto: VendorRequest): Promise<string> {
  return apiClient.put<any, string>(`${BASE}/${id}`, dto);
}

export async function deleteVendor(id: number): Promise<string> {
  return apiClient.delete<any, string>(`${BASE}/${id}`);
}

export async function restoreVendor(id: number): Promise<string> {
  return apiClient.post<any, string>(`${BASE}/${id}/restore`);
}

