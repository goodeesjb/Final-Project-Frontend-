import { apiClient } from '../../core/api/client';
import type { Tag, TagRequest } from './tagTypes';

const BASE_URL = '/api/v1/admin/tags';

// 태그 전체 목록 조회
export async function getAllTags(): Promise<Tag[]> {
  return apiClient.get<any, Tag[]>(BASE_URL);
}

// 태그 등록
export async function createTag(dto: TagRequest): Promise<string> {
  return apiClient.post<any, string>(BASE_URL, dto);
}

// 태그 수정
export async function updateTag(id: number, dto: TagRequest): Promise<string> {
  return apiClient.put<any, string>(`${BASE_URL}/${id}`, dto);
}

// 태그 삭제
export async function deleteTag(id: number): Promise<string> {
  return apiClient.delete<any, string>(`${BASE_URL}/${id}`);
}

// 태그 검색 (등록 보조용)
export async function searchTags(name: string, limit = 10): Promise<Tag[]> {
  return apiClient.get<any, Tag[]>(`${BASE_URL}/search`, {
    params: { name, limit },
  });
}
