const BASE = '/api/auth';

export interface LoginResult {
  loginId: string;
  name: string;
  role: string;
}

export async function login(data: { loginId: string; password: string }): Promise<LoginResult> {
  const res = await fetch(`${BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('아이디 또는 비밀번호가 올바르지 않습니다.');
  const text = await res.text();
  if (text.trim()) return JSON.parse(text) as LoginResult;
  return { loginId: data.loginId, name: data.loginId, role: '1' };
}

export async function join(data: {
  loginId: string;
  password: string;
  name: string;
  email: string;
  phone: string;
  termsOfService: boolean;
  privacyPolicy: boolean;
  marketingConsent: boolean;
}): Promise<void> {
  const res = await fetch(`${BASE}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('회원가입에 실패했습니다.');
}

export async function findId(data: { name: string; email: string }): Promise<string> {
  const res = await fetch(`${BASE}/find-id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('일치하는 회원 정보를 찾을 수 없습니다.');
  return res.text();
}

export async function findPw(data: { loginId: string; email: string }): Promise<void> {
  const res = await fetch(`${BASE}/find-pw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('일치하는 회원 정보를 찾을 수 없습니다.');
}
