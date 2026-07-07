const BASE = 'https://api.justmkt.shop/api/faq';
const ADMIN_BASE = 'https://api.justmkt.shop/api/admin/faq';

export interface FaqDto {
  faqId: number;
  category: string;
  question: string;
  answer: string;
  sortOrder: number;
  categoryOrder: number;
}

export interface FaqRequestDto {
  category: string;
  question: string;
  answer: string;
  sortOrder: number;
}

export async function getFaqs(): Promise<FaqDto[]> {
  const res = await fetch(BASE);
  if (!res.ok) throw new Error('FAQ를 불러오지 못했습니다.');
  const json = await res.json();
  return json.data;
}

export async function createFaq(dto: FaqRequestDto): Promise<FaqDto> {
  const res = await fetch(ADMIN_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  if (!res.ok) throw new Error('FAQ 생성에 실패했습니다.');
  const json = await res.json();
  return json.data;
}

export async function updateFaq(faqId: number, dto: FaqRequestDto): Promise<FaqDto> {
  const res = await fetch(`${ADMIN_BASE}/${faqId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
  if (!res.ok) throw new Error('FAQ 수정에 실패했습니다.');
  const json = await res.json();
  return json.data;
}

export async function deleteFaq(faqId: number): Promise<void> {
  const res = await fetch(`${ADMIN_BASE}/${faqId}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('FAQ 삭제에 실패했습니다.');
}

export async function reorderFaqCategories(orders: { category: string; categoryOrder: number }[]): Promise<void> {
  const res = await fetch(`${ADMIN_BASE}/categories/reorder`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orders),
  });
  if (!res.ok) throw new Error('카테고리 순서 변경에 실패했습니다.');
}
