import { apiClient } from '../../../core/api/client';
import type { ReviewCreateRequest, ReviewPage } from '../../../types';

// 🟢 리뷰 등록
export async function createReview(data: ReviewCreateRequest): Promise<void> {
  return apiClient.post('/api/v1/user/reviews', data);
}

// 🔵 상품별 리뷰 목록 조회
export async function fetchProductReviews(
  productId: number,
  page: number = 0,
  size: number = 10
): Promise<ReviewPage> {
  return apiClient.get(`/api/v1/products/${productId}/reviews`, {
    params: { page, size }
  });
}

// 🔴 리뷰 삭제
export async function deleteReview(reviewId: number): Promise<void> {
  return apiClient.delete(`/api/v1/user/reviews/${reviewId}`);
}

// 🟡 리뷰 수정
export async function updateReview(
  reviewId: number,
  data: { rating: number; content: string }
): Promise<void> {
  return apiClient.put(`/api/v1/user/reviews/${reviewId}`, data);
}

// 🟣 리뷰 요약 통계 조회
export async function fetchReviewSummary(
  productId: number
): Promise<{ totalCount: number; averageRating: number }> {
  return apiClient.get(`/api/v1/products/${productId}/reviews/summary`);
}
