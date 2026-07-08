import { fetchWithAuth } from './apiClient'; // 💡 똑똑한 통제실 가져오기

const BASE = 'https://api.justmkt.shop/api/users';

export interface UserInfo {
  loginId: string;
  name: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
  role: string;
}

// 💡 1. 내 정보 조회
export async function getMyInfo(): Promise<UserInfo | null> {
  const res = await fetchWithAuth(`${BASE}/me`); // 헤더 안 적어도 됨!
  if (!res.ok) throw new Error('내 정보를 불러오지 못했습니다.');

  const json = await res.json();
  return json.data as UserInfo;
}

// 💡 2. 프로필 수정
export async function updateProfile(data: { email: string; phone: string }): Promise<void> {
  const res = await fetchWithAuth(`${BASE}/me/profile`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('정보 수정에 실패했습니다.');
}

// 💡 3. 비밀번호 변경
export async function updatePassword(data: {
  currentPassword: string;
  newPassword: string;
  newPasswordCheck: string;
}): Promise<void> {
  const res = await fetchWithAuth(`${BASE}/me/password`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('비밀번호 변경에 실패했습니다.');
}

// 💡 4. 회원 탈퇴
export async function withdraw(): Promise<void> {
  const res = await fetchWithAuth(`${BASE}/me`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('회원 탈퇴에 실패했습니다.');
}
