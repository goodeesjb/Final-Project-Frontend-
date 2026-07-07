import { apiClient } from '../../../core/api/client';
import type { Tag, TagRequest } from '../../../types';

const BASE = '/api/v1/admin/tags';

export async function fetchTagList(): Promise<Tag[]> {
  return apiClient.get<any, Tag[]>(BASE);
}

export async function fetchTags(): Promise<Tag[]> {
  return fetchTagList();
}

export async function createTag(dto: TagRequest): Promise<string> {
  return apiClient.post<any, string>(BASE, dto);
}

export async function updateTag(id: number, dto: TagRequest): Promise<string> {
  return apiClient.put<any, string>(`${BASE}/${id}`, dto);
}

export async function deleteTag(id: number): Promise<void> {
  return apiClient.delete<any, void>(`${BASE}/${id}`);
}

export async function searchTags(name: string, limit: number = 10): Promise<Tag[]> {
  return apiClient.get<any, Tag[]>(`${BASE}/search`, {
    params: { name, limit }
  });
}
