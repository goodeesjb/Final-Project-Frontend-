import type { ApiResponse, Tag, TagRequest } from '../types';

const BASE = '/api/v1/admin/tags';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

export async function fetchTagList(): Promise<Tag[]> {
  const res = await fetch(BASE);
  const json = await safeJson<Tag[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function createTag(dto: TagRequest): Promise<string> {
  const res = await fetch(BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function updateTag(id: number, dto: TagRequest): Promise<string> {
  const res = await fetch(`${BASE}/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  const json = await safeJson<string>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}

export async function searchTags(name: string, limit: number = 10): Promise<Tag[]> {
  const res = await fetch(`${BASE}/search?name=${encodeURIComponent(name)}&limit=${limit}`);
  const json = await safeJson<Tag[]>(res);
  if (!json.success) throw new Error(json.error?.message);
  return json.data;
}
