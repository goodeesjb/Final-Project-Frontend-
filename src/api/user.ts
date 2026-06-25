const BASE = '/api/users';

export interface UserInfo {
  loginId: string;
  name: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
  role?: string;
}

export async function getMyInfo(): Promise<UserInfo | null> {
  const res = await fetch(`${BASE}/me`);
  if (!res.ok) throw new Error('내 정보를 불러오지 못했습니다.');
  const text = await res.text();
  if (!text.trim() || text.trim() === 'null') return null;
  return JSON.parse(text) as UserInfo;
}

export async function updateProfile(data: { email: string; phone: string }): Promise<void> {
  const res = await fetch(`${BASE}/me/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('정보 수정에 실패했습니다.');
}

export async function updatePassword(data: {
  currentPassword: string;
  newPassword: string;
  newPasswordCheck: string;
}): Promise<void> {
  const res = await fetch(`${BASE}/me/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('비밀번호 변경에 실패했습니다.');
}

export async function withdraw(): Promise<void> {
  const res = await fetch(`${BASE}/me`, { method: 'DELETE' });
  if (!res.ok) throw new Error('회원 탈퇴에 실패했습니다.');
}
