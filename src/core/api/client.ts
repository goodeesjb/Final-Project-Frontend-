import axios, { AxiosError } from 'axios';
import type { InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import type { ApiResponse } from '../../types';

// API 기본 인스턴스 생성
    export const apiClient = axios.create({
      // 🌟 깃허브 시크릿 누락 문제를 우회하기 위해 직접 진짜 도메인을 주입합니다!
      baseURL: 'https://api.justmkt.shop',
      timeout: 10000,
    });


// 1. 요청 인터셉터: JWT 액세스 토큰 자동 주입 및 Content-Type 동적 처리
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 로컬 스토리지에서 JWT 액세스 토큰을 로드하여 헤더에 주입
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // 데이터가 FormData 객체인 경우 Content-Type 헤더를 브라우저가 자동 할당하도록 제거
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    } else if (!config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json';
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 2. 응답 인터셉터: 백엔드 ApiResponse<T> 규격 언랩 및 글로벌 에러 처리
apiClient.interceptors.response.use(
  (response: AxiosResponse<ApiResponse<any>>) => {
    const apiResponse = response.data;

    // 백엔드 비즈니스 로직 성공 판단 (success: true)
    if (apiResponse.success) {
      // API 호출부에서 중복 접근하지 않도록 실제 'data' 필드만 언랩하여 직접 반환
      return apiResponse.data;
    }

    // success가 false인 경우 (비즈니스 예외)
    const businessError = new Error(apiResponse.error?.message || '알 수 없는 비즈니스 오류가 발생했습니다.');
    (businessError as any).code = apiResponse.error?.code;
    return Promise.reject(businessError);
  },
  (error: AxiosError) => {
    // HTTP status가 2xx가 아닌 에러 핸들링 (401, 403, 500 등)
    if (error.response) {
      const status = error.response.status;
      
      if (status === 401) {
        // 인증 만료 또는 실패 시 토큰 정리 후 로그인 리다이렉트
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
      
      // 서버에서 전달한 에러 메시지가 있을 경우 사용
      const responseData = error.response.data as ApiResponse<any> | undefined;
      const errorMessage = responseData?.error?.message || error.message;
      return Promise.reject(new Error(errorMessage));
    }
    
    return Promise.reject(error);
  }
);
