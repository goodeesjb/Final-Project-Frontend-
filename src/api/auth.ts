import { fetchWithAuth } from './apiClient';

const BASE = 'https://api.justmkt.shop/api/auth';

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

  const json = await res.json();

  // 이건 엑세스 토큰 집어 넣는 자리임
  localStorage.setItem('token', json.data.accessToken);
  // 그리고 이거는 리프레시 토큰 집어 넣는 자리
  // 그런데 쿠키 방식으로 바꿨기 때문에 리프레시 통은 삭제.
  // localStorage.setItem('refreshToken', json.data.refreshToken);

  // 어떤 시니어 새끼가 1로 강제 고정 해놨음. 서버실 폭파시켜버릴까보다.
  return {
    loginId: data.loginId,
    name: json.data.name,
    role: json.data.role
  };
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

  // 글자(text)로 받지 말고 JSON 객체로 변환해서 받기
  const json = await res.json();

  // 🚨 핵심: 상자를 까서 알맹이(json.data)인 아이디만 쏙 뽑아서 리턴!
  return json.data;
}

export async function findPw(data: { loginId: string; email: string }): Promise<void> {
  const res = await fetch(`${BASE}/find-pw`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('일치하는 회원 정보를 찾을 수 없습니다.');
}


export async function checkId(loginId: string): Promise<boolean> {
  // 백엔드 컨트롤러가 @GetMapping 이니까 GET 방식으로 주소 뒤에 ?loginId= 붙여서 쏨
  const res = await fetch(`${BASE}/check-id?loginId=${loginId}`, {
    method: 'GET',
    // GET 요청은 body가 필요 없음!
  });

  if (!res.ok) throw new Error('아이디 중복 확인에 실패했습니다.');

  const json = await res.json();
  // 우리가 백엔드에서 ApiResponse.success(true/false) 로 포장해서 보냈기 때문에,
  // 껍데기를 까고 알맹이(data)만 프론트 화면으로 리턴해줌
  return json.data;
}

export async function checkEmail(email: string): Promise<boolean> {
  const res = await fetch(`${BASE}/check-email?email=${email}`, {
    method: 'GET',
  });

  if (!res.ok) throw new Error('이메일 중복 확인에 실패했습니다.');

  const json = await res.json();
  return json.data;
}

// 💡 완벽한 로그아웃 함수 (최종 버전)
export async function logout(): Promise<void> {
  const res = await fetchWithAuth(`${BASE}/logout`, {
    method: 'POST',
  });

  if (!res.ok) throw new Error('로그아웃 처리에 실패했습니다.');

  // 💡 리프레시 토큰은 쿠키에서 서버가 알아서 삭제하니까 로컬 스토리지에서는 뺄 것!
  localStorage.removeItem('token');
  // localStorage.removeItem('refreshToken'); <-- 삭제!
  localStorage.removeItem('grmarket_user');
}
