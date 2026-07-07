const REISSUE_URL = 'https://api.justmkt.shop/api/auth/reissue';

export async function fetchWithAuth(url: string, options: RequestInit = {}) {
  // 1. 알아서 토큰 챙겨서 헤더에 달아주기
  const token = localStorage.getItem('token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  // 2. 일단 원래 목적지로 API 요청 쏘기
  let response = await fetch('https://api.justmkt.shop' + url, { ...options, headers });

  // 3. 만약 문지기한테 401(만료) 빠꾸를 먹었다면?
  if (response.status === 401) {
    const errorData = await response.clone().json().catch(() => null);

    // 백엔드 필터에서 우리가 정확히 세팅했던 "TOKEN_EXPIRED" 에러가 맞는지 확인
    if (errorData && errorData.error === 'TOKEN_EXPIRED') {
      const refreshToken = localStorage.getItem('refreshToken');

      if (!refreshToken) {
        throw new Error('로그인이 필요합니다.'); // 리프레시 토큰마저 없으면 진짜 아웃
      }

      try {
        // 💡 수정된 부분만 집중!
        // 💡 4. 유저 몰래 교환소로 뛰어가서 새 액세스 토큰 받아오기!
        const reissueRes = await fetch(REISSUE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include', // 🚨 이게 핵심! 쿠키를 자동으로 챙겨줌
          // body: JSON.stringify({ refreshToken }), <-- 삭제! (이제 쿠키로 감)
        });

        if (!reissueRes.ok) throw new Error('토큰 갱신 실패');

        const reissueJson = await reissueRes.json();
        const newAccessToken = reissueJson.data.accessToken;

        // 💡 5. 지갑(로컬 스토리지)에 새 통행증 꽂아넣기
        localStorage.setItem('token', newAccessToken);

        // 💡 6. 아까 실패했던 원래 요청에 새 토큰을 달아서 '자동 재시도'
        const retryHeaders = {
          ...headers,
          Authorization: `Bearer ${newAccessToken}`,
        };
        response = await fetch('https://api.justmkt.shop' + url, { ...options, headers: retryHeaders });

      } catch (err) {
        // 교환소에서조차 빠꾸 먹음(리프레시 토큰까지 죽음) -> 완벽한 로그아웃 처리 후 쫓아내기
        localStorage.removeItem('token');
        // localStorage.removeItem('refreshToken'); 이제 프론트엔드에서 리프레시 갖고 있을 일은 없음 빠이짜이찌엔
        localStorage.removeItem('grmarket_user');
        window.dispatchEvent(new Event('grmarket-auth-change'));
        window.location.href = '/login';
        throw new Error('안전한 이용을 위해 다시 로그인해 주세요.');
      }
    }
  }

  return response;
}
