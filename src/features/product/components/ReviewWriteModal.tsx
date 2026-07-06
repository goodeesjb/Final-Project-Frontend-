import React, { useState, useEffect } from 'react';
import { Star, X, CheckCircle, Box } from 'lucide-react';
import { createReview, updateReview } from '../../../api/review';
import { getImageUrl } from '../../../core/utils/image';

interface ReviewWriteModalProps {
  productId: number;
  productName: string;
  productThumbnail?: string | null;
  orderSeq?: number;          // 등록 모드 시 전달
  reviewId?: number;          // 수정 모드 시 전달
  initialData?: { rating: number; content: string }; // 수정 모드 시 초기값
  isOpen: boolean;
  onClose: () => void;
  onSubmitSuccess?: () => void;
}

interface HalfRatingInputProps {
  value: number;
  onChange: (rating: number) => void;
}

// 0.5점 단위 마우스 호버 동적 별점 입력기
const HalfRatingInput: React.FC<HalfRatingInputProps> = ({ value, onChange }) => {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const displayValue = hoverValue !== null ? hoverValue : value;
  const stars = [1, 2, 3, 4, 5];

  return (
    <div 
      className="flex items-center gap-1 select-none py-1"
      onMouseLeave={() => setHoverValue(null)}
    >
      {stars.map((starIndex) => {
        let fillType = 0; 
        if (displayValue >= starIndex) {
          fillType = 1;
        } else if (displayValue >= starIndex - 0.5) {
          fillType = 0.5;
        }

        return (
          <div 
            key={starIndex} 
            className="relative w-7 h-7 flex items-center justify-center"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-full h-full stroke-amber-400 stroke-[1.5] pointer-events-none transition-transform duration-100"
              style={{
                transform: hoverValue !== null && displayValue >= starIndex - 0.5 ? 'scale(1.15)' : 'scale(1)'
              }}

            >
              <defs>
                <linearGradient id={`modal-halfGrad-${starIndex}`}>
                  <stop offset="50%" stopColor="#fbbf24" />
                  <stop offset="50%" stopColor="transparent" />
                </linearGradient>
              </defs>
              <path
                d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"
                fill={
                  fillType === 1 
                    ? '#fbbf24' 
                    : fillType === 0.5 
                      ? `url(#modal-halfGrad-${starIndex})` 
                      : 'transparent'
                }
              />
            </svg>

            {/* 왼쪽 절반 감지 영역 */}
            <div
              className="absolute left-0 top-0 w-1/2 h-full cursor-pointer z-10"
              onMouseEnter={() => setHoverValue(starIndex - 0.5)}
              onClick={() => onChange(starIndex - 0.5)}
            />
            {/* 오른쪽 절반 감지 영역 */}
            <div
              className="absolute right-0 top-0 w-1/2 h-full cursor-pointer z-10"
              onMouseEnter={() => setHoverValue(starIndex)}
              onClick={() => onChange(starIndex)}
            />
          </div>
        );
      })}
      
      <span className="text-sm font-bold text-amber-500 ml-1.5 w-8 text-center">
        {displayValue.toFixed(1)}
      </span>
    </div>
  );
};

export const ReviewWriteModal: React.FC<ReviewWriteModalProps> = ({
  productId,
  productName,
  productThumbnail,
  orderSeq,
  reviewId,
  initialData,
  isOpen,
  onClose,
  onSubmitSuccess
}) => {
  const [rating, setRating] = useState(5.0);
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = !!reviewId;

  useEffect(() => {
    if (isOpen) {
      if (isEditMode && initialData) {
        setRating(initialData.rating);
        setContent(initialData.content);
      } else {
        setRating(5.0);
        setContent('');
      }
    }
  }, [isOpen, isEditMode, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) {
      alert('리뷰 내용을 입력해 주세요.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditMode && reviewId !== undefined) {
        await updateReview(reviewId, { rating, content });
        alert('리뷰가 수정되었습니다.');

      } else {
        if (!orderSeq) {
          alert('리뷰를 작성할 구매 상세 정보가 없습니다.');
          setIsSubmitting(false);
          return;
        }
        await createReview({
          productId,
          orderSeq,
          rating,
          content
        });
        alert('리뷰가 등록되었습니다.');
      }

      if (onSubmitSuccess) {
        onSubmitSuccess();
      }
      onClose();
    } catch (err: any) {
      alert(err.message || '리뷰 저장에 실패했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* 배경 레이어 */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity" 
        onClick={onClose}
      />

      {/* 모달 박스 */}
      <div className="relative bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl z-10 mx-4 overflow-hidden border border-gray-100 flex flex-col max-h-[90vh]">
        {/* 헤더 */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-900">
            {isEditMode ? '리뷰 수정하기' : '리뷰 작성하기'}
          </h3>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition p-1 rounded-full hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </div>

        {/* 바디 */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto py-4 space-y-5">
          {/* 상품 정보 영역 */}
          <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
            <div className="w-12 h-12 bg-white rounded-lg border border-gray-200 overflow-hidden flex items-center justify-center flex-shrink-0">
              {productThumbnail ? (
                <img 
                  src={getImageUrl(productThumbnail)} 
                  alt={productName} 
                  className="w-full h-full object-cover"
                />
              ) : (
                <Box size={20} className="text-gray-400" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-400 font-semibold mb-0.5">대상 상품</p>
              <h4 className="text-sm font-bold text-gray-800 truncate">{productName}</h4>
            </div>
          </div>

          {/* 평점 선택 */}
          <div className="space-y-2">
            <label className="block text-sm font-bold text-gray-700">
              평점 선택
            </label>
            <div className="flex items-center bg-white border border-gray-200 px-3 py-2 rounded-xl w-fit">
              <HalfRatingInput value={rating} onChange={setRating} />
            </div>
          </div>

          {/* 리뷰 내용 작성 */}
          <div className="space-y-2">
            <label className="block text-sm font-bold text-gray-700">
              리뷰 내용
            </label>
            <textarea
              placeholder="맛, 배송 등 솔직한 평을 작성해 주세요. (최대 500자)"
              maxLength={500}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full border border-gray-200 p-3.5 bg-white rounded-xl text-sm h-32 resize-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 focus:outline-none transition"
            />
            <div className="flex justify-end text-xs text-gray-400">
              <span>{content.length} / 500자</span>
            </div>
          </div>

          {/* 하단 버튼 */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="w-1/2 border border-gray-200 hover:bg-gray-50 text-gray-600 font-bold py-3 rounded-xl transition text-sm text-center"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-1/2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-bold py-3 rounded-xl transition text-sm flex items-center justify-center gap-1 shadow-md shadow-indigo-600/10"
            >
              <CheckCircle size={16} />
              {isEditMode ? '수정 완료' : '등록 완료'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
