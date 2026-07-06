import React, { useState, useEffect } from 'react';
import { MessageSquare, Star, User, Calendar, PenTool, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchProductReviews, deleteReview, fetchReviewSummary } from '../../../api/review';
import { getMyInfo, type UserInfo } from '../../../api/user';
import type { ReviewResponse } from '../../../types';
import { fetchProductDetail } from '../api/product';
import { ReviewWriteModal } from './ReviewWriteModal';

interface ProductReviewSectionProps {
  productId: number;
  onLoadSummary?: (totalCount: number, averageRating: number) => void;
}

export const ProductReviewSection: React.FC<ProductReviewSectionProps> = ({
  productId,
  onLoadSummary
}) => {
  const [reviews, setReviews] = useState<ReviewResponse[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);

  // 상품 정보 (모달 전달용)
  const [productName, setProductName] = useState('');
  const [productThumbnail, setProductThumbnail] = useState<string | null>(null);

  // 수정 모달 상태 제어
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedReviewForEdit, setSelectedReviewForEdit] = useState<ReviewResponse | null>(null);

  // 사용자 정보 조회
  useEffect(() => {
    getMyInfo()
      .then(setCurrentUser)
      .catch(() => setCurrentUser(null));
  }, []);

  // 상품 기본 정보 조회 (모달을 위해 필요)
  useEffect(() => {
    if (productId) {
      fetchProductDetail(productId)
        .then((data) => {
          setProductName(data.productName);
          setProductThumbnail(data.productThumbnail);
        })
        .catch((err) => {
          console.error('Failed to fetch product details for review modal:', err);
        });
    }
  }, [productId]);

  const loadSummary = async () => {
    if (onLoadSummary) {
      try {
        const summary = await fetchReviewSummary(productId);
        onLoadSummary(summary.totalCount, summary.averageRating);
      } catch (err: any) {
        console.error('Failed to load review summary:', err);
      }
    }
  };

  const loadReviews = async (page: number) => {
    setIsLoading(true);
    try {
      const data = await fetchProductReviews(productId, page, 10);
      setReviews(data.content);
      setTotalElements(data.totalElements);
      setTotalPages(data.totalPages);
      setCurrentPage(data.number);
    } catch (err: any) {
      console.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReviews(0);
    loadSummary();
  }, [productId]);

  // 삭제 핸들러
  const handleDeleteReview = async (reviewId: number) => {
    if (!window.confirm('정말 이 리뷰를 삭제하시겠습니까?')) return;
    try {
      await deleteReview(reviewId);
      alert('리뷰가 삭제되었습니다.');
      loadReviews(currentPage);
      loadSummary();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // 수정 핸들러
  const handleEditClick = (review: ReviewResponse) => {
    setSelectedReviewForEdit(review);
    setIsEditModalOpen(true);
  };

  const handleEditSuccess = () => {
    loadReviews(currentPage);
    loadSummary();
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 mt-8 p-6 md:p-8">
      
      {/* 컴포넌트 대제목 영역 */}
      <h2 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-4 mb-6 flex items-center gap-2">
        <MessageSquare size={20} className="text-indigo-600" />
        <span>상품 리뷰 ({totalElements})</span>
      </h2>

      {/* 📊 하단 판넬: 목록 출력용 게시판 테이블 구조 */}
      {reviews.length === 0 ? (
        <div className="py-12 text-center text-sm text-gray-400">등록된 리뷰가 존재하지 않습니다.</div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/70 text-gray-500 font-semibold text-xs tracking-wider">
                  <th className="p-3 w-20 text-center">평점</th>
                  <th className="p-3">리뷰 내용</th>
                  <th className="p-3 w-28 text-center">작성자</th>
                  <th className="p-3 w-32 text-center">등록일</th>
                  <th className="p-3 w-20 text-center">작업</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reviews.map((review) => {
                  const isOwner = currentUser && currentUser.loginId === review.writerLoginId;
                  const isAdmin = currentUser?.role === 'ADMIN';
                  const showDelete = isOwner || isAdmin;

                  return (
                    <tr key={review.reviewId} className="hover:bg-gray-50/30 transition-colors group">
                      {/* 별점 */}
                      <td className="p-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-0.5 text-amber-500 font-bold bg-amber-50/50 px-2 py-1 rounded-lg border border-amber-100/30 w-fit mx-auto">
                          <Star size={12} fill="currentColor" />
                          <span className="text-xs">{review.rating.toFixed(1)}</span>
                        </div>
                      </td>
                      
                      {/* 본문 요약 기술 */}
                      <td className="p-3">
                        <div className="flex flex-col items-start gap-1">
                          <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
                            {review.content}
                          </p>
                          {review.optionName && (
                            <span className="inline-block text-[11px] text-gray-400 font-medium bg-gray-100 px-2 py-0.5 rounded-md mt-1">
                              선택 옵션: {review.optionName}
                            </span>
                          )}
                        </div>
                      </td>
                      
                      {/* 유저 필드 */}
                      <td className="p-3 text-center text-gray-600 text-xs whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1 font-medium">
                          <User size={12} className="text-gray-400" />
                          <span>{review.writer}</span>
                        </div>
                      </td>
                      
                      {/* 타임스탬프 */}
                      <td className="p-3 text-center text-gray-400 text-xs whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <Calendar size={12} className="opacity-70" />
                          <span>{new Date(review.createdAt).toLocaleDateString()}</span>
                        </div>
                      </td>

                      {/* 작업 버튼 (수정/삭제) */}
                      <td className="p-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          {isOwner && (
                            <button
                              onClick={() => handleEditClick(review)}
                              className="text-gray-400 hover:text-indigo-600 p-1 rounded-md transition"
                              title="리뷰 수정"
                            >
                              <PenTool size={14} />
                            </button>
                          )}
                          {showDelete ? (
                            <button
                              onClick={() => handleDeleteReview(review.reviewId)}
                              className="text-gray-400 hover:text-red-500 p-1 rounded-md transition"
                              title="리뷰 삭제"
                            >
                              <Trash2 size={14} />
                            </button>
                          ) : (
                            !isOwner && <span className="text-gray-300">-</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 🔘 페이징 컨트롤러 */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 pt-4 border-t border-gray-100">
              <button
                onClick={() => loadReviews(currentPage - 1)}
                disabled={currentPage === 0 || isLoading}
                className="p-1 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-white"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs text-gray-600 font-medium">
                {currentPage + 1} / {totalPages}
              </span>
              <button
                onClick={() => loadReviews(currentPage + 1)}
                disabled={currentPage === totalPages - 1 || isLoading}
                className="p-1 border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:hover:bg-white"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* 리뷰 수정 모달 */}
      <ReviewWriteModal
        productId={productId}
        productName={productName}
        productThumbnail={productThumbnail}
        reviewId={selectedReviewForEdit?.reviewId}
        initialData={
          selectedReviewForEdit
            ? { rating: selectedReviewForEdit.rating, content: selectedReviewForEdit.content }
            : undefined
        }
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedReviewForEdit(null);
        }}
        onSubmitSuccess={handleEditSuccess}
      />

    </div>
  );
};