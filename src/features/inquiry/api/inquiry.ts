const USER_BASE = 'https://api.justmkt.shop/api/inquiry';
const ADMIN_BASE = 'https://api.justmkt.shop/api/admin/inquiry';

export interface InquiryItem {
  inquiryId: number;
  type: string;
  name: string;
  email: string;
  title: string;
  content: string;
  status: 'PENDING' | 'ANSWERED';
  answer: string | null;
  createdAt: string;
  answeredAt: string | null;
}

// 문의 접수 (유저)
export async function createInquiry(data: {
  loginId?: string;
  type: string;
  name: string;
  email: string;
  title: string;
  content: string;
}): Promise<void> {
  const res = await fetch(USER_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('문의 접수에 실패했습니다.');
}

// 문의 목록 조회 (관리자)
export async function getInquiries(status?: string): Promise<InquiryItem[]> {
  const url = status ? `${ADMIN_BASE}?status=${status}` : ADMIN_BASE;
  const res = await fetch(url);
  if (!res.ok) throw new Error('문의 목록을 불러오지 못했습니다.');
  const json = await res.json();
  return json.data;
}

// 내 문의 목록 (유저)
export async function getMyInquiries(loginId: string): Promise<InquiryItem[]> {
  const res = await fetch(`https://api.justmkt.shop/api/inquiry/my?loginId=${encodeURIComponent(loginId)}`);
  if (!res.ok) throw new Error('문의 내역을 불러오지 못했습니다.');
  const json = await res.json();
  return json.data;
}

// 문의 단건 조회 (관리자)
export async function getInquiry(inquiryId: number): Promise<InquiryItem> {
  const res = await fetch(`${ADMIN_BASE}/${inquiryId}`);
  if (!res.ok) throw new Error('문의를 불러오지 못했습니다.');
  const json = await res.json();
  return json.data;
}

// 답변 등록/수정 (관리자)
export async function answerInquiry(inquiryId: number, answer: string): Promise<void> {
  const res = await fetch(`${ADMIN_BASE}/${inquiryId}/answer`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answer }),
  });
  if (!res.ok) throw new Error('답변 등록에 실패했습니다.');
}
