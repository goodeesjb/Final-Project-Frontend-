import React, { useEffect, useState } from 'react';
import { ArrowLeft, Box, Tag, Layers, ShieldCheck, ShoppingCart, CreditCard } from 'lucide-react';
import { fetchProductDetail } from '../api/product';
import type { ProductDetail, ProductOption } from '../api/product';
import { getImageUrl } from '../../../core/utils/image';
import { ProductReviewSection } from './ProductReviewSection';
import { fetchReviewSummary } from '../api/review';
import Header from '@/components/Header'; // 👈 1. 헤더 컴포넌트를 임포트합니다. (프로젝트 내부 실제 경로로 확인 필요)

export const ProductDetailPage: React.FC = () => {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState<ProductOption | null>(null);
  const [reviewSummary, setReviewSummary] = useState<{ totalCount: number; averageRating: number } | null>(null);

  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    let productIdStr = queryParams.get('id');
    const id = Number(productIdStr);

    if (!productIdStr || isNaN(id)) {
      setError('올바르지 않은 접근이거나 상품 ID가 유효하지 않습니다.');
      setLoading(false);
      return;
    }

    const loadDetail = async () => {
      try {
        setLoading(true);
        const data = await fetchProductDetail(id); 
        setProduct(data);
        
        const availableOption = data.options?.find(opt => !opt.isDeleted);
        if (availableOption) setSelectedOption(availableOption);

        try {
          const summary = await fetchReviewSummary(id);
          setReviewSummary(summary);
        } catch (err) {
          console.error('리뷰 요약 로드 실패:', err);
        }
      } catch (err: any) {
        setError(err.message || '상품 정보를 불러오는 중 오류가 발생했습니다.');
      } finally {
        setLoading(false);
      }
    };

    loadDetail();
  }, []);

  // 💡 중요: 로딩이나 에러 화면 상태일 때도 헤더가 상단에 계속 보이도록 구조 변경
  if (loading) return (
    <>
      <Header cartCount={0} />
      <div className="min-h-screen flex items-center justify-center text-gray-500 font-medium">상품 정보를 불러오는 중...</div>
    </>
  );
  
  if (error) return (
    <>
      <Header cartCount={0} />
      <div className="min-h-screen flex items-center justify-center text-red-500 font-medium">{error}</div>
    </>
  );
  
  if (!product) return (
    <>
      <Header cartCount={0} />
      <div className="min-h-screen flex items-center justify-center text-gray-500 font-medium">선택하신 상품을 찾을 수 없습니다.</div>
    </>
  );

  const finalPrice = product.productPrice + (selectedOption?.additionalPrice || 0);

  return (
    <>
      {/* 👈 2. 최상단에 메인 헤더를 주입합니다. */}
      <Header cartCount={0} />

      {/* 👈 3. 본문 영역을 감싸 전체 레이아웃을 조절합니다. */}
      <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          
          {/* 상단 브레드크럼 및 뒤로가기 */}
          <div className="flex items-center justify-between mb-6">
            <button 
              onClick={() => window.history.back()} 
              className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium transition"
            >
              <ArrowLeft size={16} />
              이전 페이지
            </button>
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <Layers size={13} />
              <span>{product.categoryName}</span>
              <span>&gt;</span>
              <span>{product.vendorName}</span>
            </div>
          </div>

          {/* 메인 레이아웃 패널 */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden grid grid-cols-1 md:grid-cols-12 gap-8 p-6 md:p-8">
            
            {/* 왼쪽: 대형 대표 이미지 공간 */}
            <div className="md:col-span-5 flex flex-col gap-4">
              <div className="w-full aspect-square bg-gray-50 rounded-xl border border-gray-100 overflow-hidden flex items-center justify-center">
                {product.productThumbnail ? (
                  <img 
                    src={getImageUrl(product.productThumbnail)} 
                    alt={product.productName} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-gray-400 flex flex-col items-center gap-2">
                    <Box size={48} strokeWidth={1} />
                    <span className="text-sm">이미지 준비 중</span>
                  </div>
                )}
              </div>
            </div>

            {/* 오른쪽: 상품 정보 및 옵션/구매 콘솔 */}
            <div className="md:col-span-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                    {product.vendorName}
                  </span>
                  {product.status !== 'SALE' && (
                    <span className="text-xs font-semibold text-red-600 bg-red-50 px-2 py-0.5 rounded">
                      판매중지
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 flex-wrap mb-3">
                  <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
                    {product.productName}
                  </h1>
                  
                  {reviewSummary && (
                    <button
                      onClick={() => {
                        const el = document.getElementById('product-review-section');
                        if (el) el.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="flex items-center gap-1.5 bg-amber-50/50 hover:bg-amber-100/80 border border-amber-200/60 hover:border-amber-300 transition-all px-2.5 py-1 rounded-xl text-xs cursor-pointer select-none font-bold text-amber-800 shadow-xs"
                    >
                      <span className="text-amber-500 text-sm">★</span>
                      <span>{reviewSummary.averageRating > 0 ? reviewSummary.averageRating.toFixed(1) : '0.0'}</span>
                      <span className="text-amber-300/80">|</span>
                      <span className="text-slate-500 text-[10px] font-medium">리뷰 {reviewSummary.totalCount}개</span>
                    </button>
                  )}
                </div>

                {/* 해시태그 목록 */}
                {product.tags && product.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-5">
                    {product.tags.map((tag, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 bg-blue-50/50 text-blue-600 text-xs px-2.5 py-1 rounded-md border border-blue-100/50">
                        <Tag size={10} />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <hr className="border-gray-100 my-4" />

                {/* 금액 디스플레이 */}
                <div className="mb-6">
                  <span className="text-xs text-gray-400 block mb-1">기본 판매가</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-gray-900">{product.productPrice.toLocaleString()}</span>
                    <span className="text-lg font-bold text-gray-700">원</span>
                  </div>
                </div>

                {/* 옵션 선택 드롭다운 */}
                {product.options && product.options.length > 0 && (
                  <div className="mb-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">선택 옵션</label>
                    <select 
                      className="w-full p-3 bg-white border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition cursor-pointer"
                      value={selectedOption?.productOptionId || ''}
                      onChange={(e) => {
                        const opt = product.options.find(o => o.productOptionId === Number(e.target.value));
                        if (opt) setSelectedOption(opt);
                      }}
                    >
                      {product.options
                        .filter(opt => !opt.isDeleted)
                        .map((opt) => (
                          <option 
                            key={opt.productOptionId} 
                            value={opt.productOptionId}
                            disabled={opt.optionStock === 0}
                          >
                            {opt.optionName} 
                            {opt.additionalPrice != 0 ? ` (${opt.additionalPrice.toLocaleString()}원)` : ''}
                            {opt.optionStock === 0 ? ' [품절]' : ` [재고: ${opt.optionStock}개]`}
                            {opt.isPromotion ? ' 🔥[특가]' : ''}
                          </option>
                        ))}
                    </select>
                  </div>
                )}
              </div>

              {/* 결제 및 장바구니 제어 바 */}
              <div className="mt-6 bg-gray-50 border border-gray-100 p-4 rounded-2xl">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm font-semibold text-gray-600">주문 금액</span>
                  <span className="text-2xl font-black text-blue-600">{finalPrice.toLocaleString()}원</span>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    className="flex items-center justify-center gap-2 border border-gray-300 bg-white hover:bg-gray-100 text-gray-700 font-bold py-3 px-4 rounded-xl transition text-sm"
                    disabled={product.totalStock === 0 || (selectedOption && selectedOption.optionStock === 0)}
                  >
                    <ShoppingCart size={18} />
                    장바구니
                  </button>
                  <button 
                    className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl transition text-sm disabled:bg-gray-300"
                    disabled={product.totalStock === 0 || (selectedOption && selectedOption.optionStock === 0)}
                  >
                    <CreditCard size={18} />
                    {product.totalStock === 0 ? '품절되었습니다' : '바로 구매'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 하단: 디테일 설명 (이미지 다중 출력 및 텍스트 렌더링) */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 mt-8 p-6 md:p-8">
            <h2 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-4 mb-6">상품 상세 정보</h2>
            
            <div className="flex flex-col gap-6">
              {product.productContent && product.productContent.includes('.') ? (
                <div className="w-full flex flex-col gap-4 items-center bg-gray-50/30 p-4 rounded-xl">
                  {product.productContent
                    .split(',')
                    .map((fileName) => fileName.trim())
                    .filter((fileName) => fileName !== '')
                    .map((fileName, idx) => (
                      <div 
                        key={`${fileName}-${idx}`} 
                        className="w-full max-w-3xl border border-gray-100 rounded-lg overflow-hidden shadow-xs bg-white"
                      >
                        <img
                          src={getImageUrl(fileName)}
                          alt={`상세 설명 이미지 ${idx + 1}`}
                          className="w-full h-auto object-contain block mx-auto"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                    ))
                  }
                </div>
              ) : null}

              {(!product.productContent || !product.productContent.includes('.')) && (
                <div 
                  className="prose max-w-none text-gray-800 leading-relaxed text-sm min-h-[150px]"
                  dangerouslySetInnerHTML={{ 
                    __html: product.productContent || '<p className="text-gray-400">등록된 상세 설명이 없습니다.</p>' 
                  }} 
                />
              )}
            </div>
          </div>
          
          <div id="product-review-section">
            <ProductReviewSection productId={product.productId} />
          </div>
        </div>
      </div>
    </>
  );
};