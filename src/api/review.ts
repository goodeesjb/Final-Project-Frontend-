import type { ApiResponse, ReviewCreateRequest, ReviewPage } from '../types';

const BASE = '/api/v1';

async function safeJson<T>(res: Response): Promise<ApiResponse<T>> {
  const text = await res.text();
  if (!text.trim()) throw new Error(`서버 응답 없음 (HTTP ${res.status})`);
  return JSON.parse(text) as ApiResponse<T>;
}

// 🟢 리뷰 등록
export async function createReview(data: ReviewCreateRequest): Promise<void> {
  const res = await fetch(`${BASE}/user/reviews`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const json = await safeJson<void>(res);
  if (!json.success) {
    throw new Error(json.error?.message || '리뷰 등록에 실패했습니다.');
  }
}

// 🔵 상품별 리뷰 목록 조회
export async function fetchProductReviews(
  productId: number,
  page: number = 0,
  size: number = 10
): Promise<ReviewPage> {
  const res = await fetch(`${BASE}/products/${productId}/reviews?page=${page}&size=${size}`);
  const json = await safeJson<ReviewPage>(res);
  if (!json.success) {
    throw new Error(json.error?.message || '리뷰 목록을 불러오지 못했습니다.');
  }
  return json.data;
}

// 🔴 리뷰 삭제
export async function deleteReview(reviewId: number): Promise<void> {
  const res = await fetch(`${BASE}/user/reviews/${reviewId}`, {
    method: 'DELETE',
  });
  const json = await safeJson<void>(res);
  if (!json.success) {
    throw new Error(json.error?.message || '리뷰 삭제에 실패했습니다.');
  }
}

// 🟡 리뷰 수정
export async function updateReview(
  reviewId: number,
  data: { rating: number; content: string }
): Promise<void> {
  const res = await fetch(`${BASE}/user/reviews/${reviewId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const json = await safeJson<void>(res);
  if (!json.success) {
    throw new Error(json.error?.message || '리뷰 수정에 실패했습니다.');
  }
}

// 🟣 리뷰 요약 통계 조회
export async function fetchReviewSummary(
  productId: number
): Promise<{ totalCount: number; averageRating: number }> {
  const res = await fetch(`${BASE}/products/${productId}/reviews/summary`);
  const json = await safeJson<{ totalCount: number; averageRating: number }>(res);
  if (!json.success) {
    throw new Error(json.error?.message || '리뷰 요약을 불러오지 못했습니다.');
  }
  return json.data;
}
