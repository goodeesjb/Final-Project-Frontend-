import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit, Trash2, ChevronRight, Package, X, RotateCcw, Loader2, 
        Image as ImageIcon, Building2, Eye, EyeOff, FileImage } from 'lucide-react';
import { useProductList } from '../hooks/useProductList';
import { useProductForm } from '../hooks/useProductForm';
import { fetchProductDetail } from '../api/product';
import { ImageViewerForPreview } from './ImagePreviewer';
import type { Product, Category, Vendor } from '../../../types';
import { Tooltip } from '../../../components/ui/tooltip';
import { getImageUrl } from '../../../core/utils/image';



interface ProductListStepProps {
  selectedProduct: Product | null;
  setSelectedProduct: (p: Product | null) => void;
  categoryList: Category[];
  vendorList: Vendor[];
  addLog: (type: 'info' | 'success' | 'error', message: string) => void;
  refreshTrigger?: number;
  onOpenVendorModal: () => void;
  lowStockLink?: { productId: number; productOptionId: number | null } | null;
}

export function ProductListStep({
  selectedProduct,
  setSelectedProduct,
  categoryList,
  vendorList,
  addLog,
  refreshTrigger,
  onOpenVendorModal,
  lowStockLink
}: ProductListStepProps) {
  const thumbnailInputRef = React.useRef<HTMLInputElement>(null);

  // 1단계 상품 리스트 로직
  const {
    products,
    loadingProducts,
    searchKeyword,
    setSearchKeyword,
    productFilterStatus,
    setProductFilterStatus,
    brokenImages,
    setBrokenImages,
    currentPage,
    setCurrentPage,
    totalPages,
    totalElements,
    loadProducts,
    handleDeleteProduct,
    handleRestoreProduct
  } = useProductList(addLog, refreshTrigger);

  // 💡 [추가] 대시보드 재고부족 링크 클릭 시 해당 상품 자동 선택 및 포커싱 이펙트
  useEffect(() => {
    if (lowStockLink && products && products.length > 0) {
      const foundProduct = products.find(p => p.productId === lowStockLink.productId);
      if (foundProduct) {
        if (selectedProduct?.productId !== foundProduct.productId) {
          fetchProductDetail(foundProduct.productId)
            .then(detail => {
              setSelectedProduct(detail);
              addLog('success', `[재고부족 링크 연동] 상품 '${foundProduct.productName}' 자동 활성화 완료.`);
            })
            .catch(err => {
              console.error('링크 연동 상품 상세 로드 실패', err);
            });
        }
      }
    }
  }, [lowStockLink, products, setSelectedProduct]);

  // 모달용 상태 (1단계 캡슐화)
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [hasPreviewOpened, setHasPreviewOpened] = useState(false);
  // 설명 이미지용 임시 호버 보기 상태
  const [hoveredFile, setHoveredFile] = useState<File | null>(null);

  const handleCloseModal = () => {
    setShowProductModal(false);
    setEditingProduct(null);
    setHasPreviewOpened(false);
    setHoveredFile(null);
  };

  // 상품 등록/수정 폼 훅
  const {
    loadingDetail,
    prodName, setProdName,
    prodPrice, setProdPrice,
    prodType, setProdType,
    prodContent, setProdContent,
    selectedParentCode, setSelectedParentCode,
    selectedChildCode, setSelectedChildCode,
    prodVendorId, setProdVendorId,
    prodTags, setProdTags,
    tagInput, setTagInput,
    searchedTags,
    showTagSuggestions, setShowTagSuggestions,
    existingThumbnail, setExistingThumbnail,
    thumbnailFile, setThumbnailFile,
    detailImageFiles, setDetailImageFiles,
    handleSubmit
  } = useProductForm(
    editingProduct,
    categoryList,
    handleCloseModal,
    async () => {
      loadProducts(currentPage);
      if (editingProduct && selectedProduct?.productId === editingProduct.productId) {
        try {
          const detail = await fetchProductDetail(editingProduct.productId);
          setSelectedProduct(detail);
        } catch (err) {
          console.error('수정 완료 후 selectedProduct 동기화 실패', err);
        }
      }
    },
    addLog
  );



  // 1단계 상품 삭제/복구 후 2단계 상단 뷰 실시간 연동을 위한 로컬 래퍼 핸들러
  const onDeleteProduct = async (productId: number, productName: string) => {
    await handleDeleteProduct(productId, productName);
    if (selectedProduct?.productId === productId) {
      try {
        const detail = await fetchProductDetail(productId);
        setSelectedProduct(detail);
      } catch (err) {
        setSelectedProduct(null);
      }
    }
  };

  const onRestoreProduct = async (productId: number, productName: string) => {
    await handleRestoreProduct(productId, productName);
    if (selectedProduct?.productId === productId) {
      try {
        const detail = await fetchProductDetail(productId);
        setSelectedProduct(detail);
      } catch (err) {
        console.error('복구 완료 후 selectedProduct 동기화 실패', err);
      }
    }
  };

  // 상세 이미지 개별 미리보기 아이템 컴포넌트
  const DetailImagePreviewItem = ({
    file,
    index,
    totalCount,
    onMove,
    onRemove,
    currentPreviewedFile,
    onPreviewClick
  }: {
    file: File;
    index: number;
    totalCount: number;
    onMove: (index: number, direction: 'up' | 'down') => void;
    onRemove: (index: number) => void;
    currentPreviewedFile: File | string | null;
    onPreviewClick: (file: File) => void;
  }) => {
    const isCurrentlyPreviewed = 
      currentPreviewedFile && 
      (typeof currentPreviewedFile === 'string' 
        ? currentPreviewedFile === file.name 
        : currentPreviewedFile.name === file.name);

    return (
      <div className="flex items-center justify-between p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs hover:bg-slate-100 transition-colors">
        <div className="flex items-center gap-2 truncate">
          <Tooltip content={isCurrentlyPreviewed ? "미리보기 닫기" : "상세 이미지 미리보기"}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewClick(file);
              }}
              className={`p-1 rounded transition-colors flex-shrink-0 flex items-center justify-center w-5 h-5 cursor-pointer border ${
                isCurrentlyPreviewed
                  ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100 shadow-xs'
                  : 'bg-indigo-50 border-indigo-100 text-indigo-600 hover:bg-indigo-100'
              }`}
            >
              {isCurrentlyPreviewed ? <X size={10} /> : <FileImage size={12} />}
            </button>
          </Tooltip>
          <span className="truncate max-w-[150px] font-medium text-slate-700">{file.name}</span>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Tooltip content="위로 이동">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMove(index, 'up')}
              className="p-1 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-500 disabled:opacity-40 disabled:hover:bg-white transition-colors flex items-center justify-center w-5 h-5 text-[8px]"
            >
              ▲
            </button>
          </Tooltip>
          <Tooltip content="아래로 이동">
            <button
              type="button"
              disabled={index === totalCount - 1}
              onClick={() => onMove(index, 'down')}
              className="p-1 bg-white hover:bg-slate-200 border border-slate-200 rounded text-slate-500 disabled:opacity-40 disabled:hover:bg-white transition-colors flex items-center justify-center w-5 h-5 text-[8px]"
            >
              ▼
            </button>
          </Tooltip>
          <Tooltip content="삭제">
            <button
              type="button"
              onClick={() => onRemove(index)}
              className="p-1 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded transition-colors flex items-center justify-center w-5 h-5"
            >
              <X size={12} />
            </button>
          </Tooltip>
        </div>
      </div>
    );
  };

  // 상세 이미지 업로드 처리
  const handleDetailImagesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArr = Array.from(e.target.files);
      setDetailImageFiles(prev => [...prev, ...filesArr]);
    }
  };

  // 상세 이미지 순서 이동
  const handleMoveDetailImage = (index: number, direction: 'up' | 'down') => {
    const nextIndex = direction === 'up' ? index - 1 : index + 1;
    if (nextIndex < 0 || nextIndex >= detailImageFiles.length) return;
    const updated = [...detailImageFiles];
    const temp = updated[index];
    updated[index] = updated[nextIndex];
    updated[nextIndex] = temp;
    setDetailImageFiles(updated);
  };

  // 상세 이미지 제거
  const handleRemoveDetailImage = (index: number) => {
    setDetailImageFiles(prev => prev.filter((_, i) => i !== index));
  };



  // 클릭으로 상세 이미지 미리보기 토글 및 모달 락킹 제어
  const handlePreviewClick = (file: File) => {
    const isSame = 
      hoveredFile && 
      (typeof hoveredFile === 'string' 
        ? hoveredFile === file.name 
        : hoveredFile.name === file.name);
    
    if (isSame) {
      setHoveredFile(null);
      setHasPreviewOpened(false);
    } else {
      setHoveredFile(file);
      setHasPreviewOpened(true);
    }
  };

  const handleFormBgClick = () => {
    if (hasPreviewOpened) {
      setHoveredFile(null);
      setHasPreviewOpened(false);
    }
  };

  return (
  <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[480px] lg:h-[calc(100vh-240px)] min-h-[450px]">
    <div className="flex justify-between items-center mb-4 select-none">
      <div className="flex items-center gap-2">
        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
          <Package size={18} />
        </div>
        <div>
          <h3 className="font-bold text-slate-800 text-sm sm:text-base flex items-center gap-1.5">
            <span>1단계: 상품 선택</span>
          </h3>
          <p className="text-xs text-slate-400">상품을 생성, 수정, 삭제 및 선택하십시오.</p>
        </div>
      </div>
      
      {/* 🛠️ 우측 툴바 버튼 그룹 */}
      <div className="flex items-center gap-1.5">
        {/* 🔥 새롭게 추가된 업체 관리 버튼 */}
        <Tooltip content="업체 관리">
          <button
            onClick={onOpenVendorModal} // 부모로부터 전달받은 모달 오픈 함수 실행
            className="p-2 border border-slate-200 bg-white hover:bg-slate-50 hover:text-indigo-600 text-slate-600 rounded-lg transition-all flex items-center justify-center w-9 h-9 shadow-sm"
          >
            <Building2 size={14} />
          </button>
        </Tooltip>

<Tooltip content={productFilterStatus === 1 ? '중지 및 삭제된 상품 목록 보기' : '정상 판매중인 상품 목록 보기'}>
  <button
    onClick={() => {
      const nextStatus = productFilterStatus === 1 ? -1 : 1;
      setProductFilterStatus(nextStatus);
    }}
    // 💡 아래 품절 버튼과 hover 위치, border 순서까지 완벽히 통일
    className={`p-2 rounded-lg border flex items-center justify-center w-9 h-9 transition-all shadow-sm ${
      productFilterStatus === 1
        ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50' // ⚪ 평소 상태
        : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'  // 🔴 중지상품 조회 상태 (-1)
    }`}
  >
    {/* 💡 품절 버튼의 뜬 눈/감은 눈 로직과 직관성 일치 */}
    {productFilterStatus === 1 ? <EyeOff size={14} /> : <Eye size={14} />}
  </button>
</Tooltip>

<Tooltip content="신규 상품 등록">
  <button
    onClick={() => {
      setEditingProduct(null);
      setHasPreviewOpened(false);
      setShowProductModal(true);
    }}
    className="p-2 border border-indigo-200 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-all flex items-center justify-center w-9 h-9 shadow-sm"
  >
    <Plus size={14} />
  </button>
</Tooltip>
      </div>
    </div>

      {/* 검색 바 */}
      <div className="relative mb-3">
        <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
        <input
          type="text"
          placeholder="상품명 검색..."
          value={searchKeyword}
          onChange={e => setSearchKeyword(e.target.value)}
          className="w-full pl-9 pr-20 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
        />
        {searchKeyword && (
          <div className="absolute right-12 top-2">
            <Tooltip content="검색어 지우기">
              <button
                onClick={() => {
                  setSearchKeyword('');
                }}
                className="p-1 text-slate-400 hover:text-rose-500 transition-colors flex items-center justify-center"
              >
                <X size={14} />
              </button>
            </Tooltip>
          </div>
        )}
        <button
          onClick={() => loadProducts(searchKeyword)}
          className="absolute right-2 top-1.5 px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-[10px] font-bold text-slate-600 transition-colors"
        >
          검색
        </button>
      </div>

      {/* 리스트 목록 */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {loadingProducts ? (
          <div className="flex flex-col items-center justify-center h-full py-8 text-slate-400 gap-2">
            <Loader2 className="animate-spin text-indigo-500" size={24} />
            <span className="text-xs font-semibold">상품 목록 조회 중...</span>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs font-medium space-y-1 flex-1">
            {productFilterStatus === 1 ? (
              <>
                <p>조회된 상품이 없습니다.</p>
                <button 
                  onClick={() => setProductFilterStatus(-1)}
                  className="text-indigo-600 hover:text-indigo-800 font-bold underline"
                >
                  삭제/중지된 상품 목록 보기
                </button>
              </>
            ) : (
              <>
                <p>조회된 상품이 없습니다.</p>
                <button 
                  onClick={() => setProductFilterStatus(1)}
                  className="text-indigo-600 hover:text-indigo-800 font-bold underline"
                >
                  판매중인 상품 목록 보기
                </button>
              </>
            )}
          </div>
        ) : (
          products.map(p => {
            const isSelected = selectedProduct?.productId === p.productId;
            const isDeleted = p.status === 'DELETED';
            return (
              <div
                key={p.productId}
                onClick={async () => {
                  setSelectedProduct(p);
                  try {
                    const detail = await fetchProductDetail(p.productId);
                    setSelectedProduct(detail);
                  } catch (err) {
                    console.error('상품 상세 동기화 실패', err);
                  }
                }}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex justify-between items-center group relative ${
                  isSelected
                    ? 'bg-indigo-50/70 border-indigo-500/50 shadow-sm ring-1 ring-indigo-500/20'
                    : isDeleted
                      ? 'border-slate-200 bg-slate-100 opacity-60'
                      : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative w-10 h-10 flex-shrink-0 select-none">
                    {p.productThumbnail && !brokenImages.includes(p.productId) ? (
                      <img 
                        src={getImageUrl(p.productThumbnail)} 
                        alt="" 
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-slate-50"

                        onError={() => {
                          setBrokenImages(prev => [...prev, p.productId]);
                        }}
                      />
                    ) : p.productThumbnail ? (
                      <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500">
                        <ImageIcon size={16} />
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-300">
                        <ImageIcon size={16} />
                      </div>
                    )}
                    {p.productType === 1 && (
                      <span className="absolute -left-1.5 -top-1.5 px-1 py-0.5 bg-sky-500 text-white rounded text-[8px] font-bold leading-none scale-90 shadow-sm border border-sky-400">
                        냉장
                      </span>
                    )}
                    {p.productType === 2 && (
                      <span className="absolute -left-1.5 -top-1.5 px-1 py-0.5 bg-blue-600 text-white rounded text-[8px] font-bold leading-none scale-90 shadow-sm border border-blue-500">
                        냉동
                      </span>
                    )}
                  </div>
                  
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`font-bold text-xs sm:text-sm ${isDeleted ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                        {p.productName}
                      </span>
                      <span className="text-[8px] text-slate-400/80 tracking-wider font-mono">ID:{p.productId}</span>
                      {isDeleted && (
                        <span className="px-1.5 py-0.5 bg-slate-200 border border-slate-300 text-slate-500 rounded text-[9px] font-bold">
                          중지됨
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1.5 text-[10px]">
                      <span className="text-indigo-600 font-semibold">{p.productPrice.toLocaleString()}원</span>
                      <span className="text-slate-300">|</span>
                      <span className="text-slate-500 font-medium">{p.categoryName || '카테고리 없음'} </span>
                      <span className="text-slate-300">|</span>
                      <span className={`font-semibold ${p.totalStock <= 0 ? 'text-rose-500' : 'text-emerald-600'}`}>총재고: {(p.totalStock ?? 0).toLocaleString()}개</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <div className="hidden group-hover:flex gap-1 absolute right-8 top-1/2 -translate-y-1/2 z-10">
                    {isDeleted ? (
                      <Tooltip content="판매 복구">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onRestoreProduct(p.productId, p.productName);
                          }}
                          className="p-1 text-slate-400 hover:text-emerald-600 transition-colors flex items-center justify-center"
                        >
                          <RotateCcw size={13} />
                        </button>
                      </Tooltip>
                    ) : (
                      <>
                        <Tooltip content="상품 수정">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingProduct(p);
                              setHasPreviewOpened(false);
                              setShowProductModal(true);
                            }}
                            className="p-1 text-slate-400 hover:text-amber-600 transition-colors flex items-center justify-center"
                          >
                            <Edit size={13} />
                          </button>
                        </Tooltip>
                        <Tooltip content="판매 중지(삭제)">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteProduct(p.productId, p.productName);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 transition-colors flex items-center justify-center"
                          >
                            <Trash2 size={13} />
                          </button>
                        </Tooltip>
                      </>
                    )}
                  </div>
                  <ChevronRight size={14} className={isSelected ? 'text-indigo-600' : 'text-slate-400'} />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 🔢 1단계: 숫자 버튼식 페이지네이션 내비게이션 */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-1.5 py-3 border-t border-slate-100 bg-white select-none shrink-0">
          <button
            type="button"
            disabled={currentPage === 0}
            onClick={() => setCurrentPage(currentPage - 1)}
            className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-all shadow-xs shrink-0 flex items-center justify-center w-8 h-8 font-bold"
            title="이전 페이지"
          >
            &lt;
          </button>
          
          <div className="flex gap-1 overflow-x-auto max-w-[200px] no-scrollbar">
            {Array.from({ length: totalPages }).map((_, idx) => {
              const isActive = currentPage === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentPage(idx)}
                  className={`w-8 h-8 text-xs font-bold rounded-lg border transition-all ${
                    isActive
                      ? 'bg-indigo-600 border-indigo-600 text-white shadow-md shadow-indigo-600/10'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={currentPage === totalPages - 1}
            onClick={() => setCurrentPage(currentPage + 1)}
            className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-all shadow-xs shrink-0 flex items-center justify-center w-8 h-8 font-bold"
            title="다음 페이지"
          >
            &gt;
          </button>
        </div>
      )}

      {/* 상품 등록/수정 전용 백그라운드 모달 */}

      {showProductModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50">
          <div 
            style={{ left: hasPreviewOpened ? 'calc(50% - 491px)' : 'calc(50% - 256px)' }}
            className="fixed top-1/2 -translate-y-1/2 bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg h-[90vh] max-h-[90vh] flex flex-col overflow-hidden transition-all duration-300 ease-out"
            onClick={handleFormBgClick}
          >
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
                <Package size={18} className="text-indigo-600" />
                <span>{editingProduct ? '상품 정보 수정' : '신규 상품 등록'}</span>
              </h3>
              <button 
                onClick={() => {
                  setShowProductModal(false);
                  setEditingProduct(null);
                  setHasPreviewOpened(false);
                  setHoveredFile(null);
                }}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} className="flex-1 flex flex-col overflow-hidden min-h-[300px]">
              <div className="p-5 flex-1 overflow-y-auto space-y-4 custom-scrollbar text-slate-800">
              {loadingDetail ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-2 py-16 text-slate-400">
                  <Loader2 className="animate-spin text-indigo-500" size={32} />
                  <span className="text-xs font-semibold">상품 상세 정보를 불러오는 중...</span>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">상품명</label>
                      <input
                        type="text"
                        value={prodName}
                        onChange={e => setProdName(e.target.value)}
                        placeholder="상품명 입력"
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">가격 (원)</label>
                      <input
                        type="number"
                        value={prodPrice}
                        onChange={e => setProdPrice(e.target.value)}
                        placeholder="가격 입력"
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">보관 타입</label>
                      <select
                        value={prodType}
                        onChange={e => setProdType(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      >
                        <option value="1">냉장 (REFRIGERATED)</option>
                        <option value="2">냉동 (FROZEN)</option>
                        <option value="3">상온 (ROOM_TEMP)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">담당 업체 (Vendor)</label>
                      <select
                        value={prodVendorId}
                        onChange={e => setProdVendorId(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      >
                        <option value="">업체 선택</option>
                        {vendorList.map(v => (
                          <option key={v.vendorId} value={v.vendorId}>{v.vendorName}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">대분류 카테고리</label>
                      <select
                        value={selectedParentCode}
                        onChange={e => {
                          setSelectedParentCode(e.target.value);
                          setSelectedChildCode('');
                        }}
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      >
                        <option value="">대분류 선택</option>
                        {categoryList.map(c => (
                          <option key={c.categoryCode} value={c.categoryCode}>{c.categoryName}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">중분류 카테고리</label>
                      <select
                        value={selectedChildCode}
                        onChange={e => setSelectedChildCode(e.target.value)}
                        disabled={!selectedParentCode}
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white disabled:bg-slate-100 disabled:text-slate-400 focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                      >
                        <option value="">중분류 선택 (미지정 가능)</option>
                        {categoryList
                          .find(p => String(p.categoryCode) === selectedParentCode)
                          ?.subCategory?.map((child: any) => (
                            <option key={child.categoryCode} value={child.categoryCode}>{child.categoryName}</option>
                          ))
                        }
                      </select>
                    </div>
                  </div>
                  
                  {/* 태그 검색 입력 영역 */}
                  <div className="space-y-1 relative">
                    <label className="text-xs text-slate-500 font-bold block">태그 설정</label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {prodTags.map((tag, idx) => (
                        <span key={idx} className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 border border-slate-200">
                          {tag}
                          <button 
                            type="button"
                            onClick={() => setProdTags(prodTags.filter((_, i) => i !== idx))} 
                            className="text-slate-400 hover:text-rose-600 font-bold"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      {prodTags.length === 0 && <span className="text-xs text-slate-400 italic">설정된 태그 없음</span>}
                    </div>
                    <input
                      type="text"
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const t = tagInput.trim();
                          if (t && !prodTags.includes(t)) setProdTags([...prodTags, t]);
                          setTagInput('');
                          setShowTagSuggestions(false);
                        }
                      }}
                      placeholder="태그 입력 후 엔터..."
                      className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                    />
                    {showTagSuggestions && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-30 max-h-32 overflow-y-auto">
                        {searchedTags.length > 0 ? (
                          searchedTags.map(tagObj => (
                            <div
                              key={tagObj.tagId}
                              onClick={() => {
                                if (!prodTags.includes(tagObj.tagName)) setProdTags([...prodTags, tagObj.tagName]);
                                setTagInput('');
                                setShowTagSuggestions(false);
                              }}
                              className="p-2 text-xs hover:bg-slate-50 cursor-pointer border-b last:border-0 border-slate-100"
                            >
                              {tagObj.tagName}
                            </div>
                          ))
                        ) : tagInput.trim() ? (
                          <div
                            onClick={() => {
                              const t = tagInput.trim();
                              if (t && !prodTags.includes(t)) setProdTags([...prodTags, t]);
                              setTagInput('');
                              setShowTagSuggestions(false);
                            }}
                            className="p-3 text-[11px] text-indigo-600 font-bold hover:bg-indigo-50 cursor-pointer"
                          >
                            일치 결과 없음. "{tagInput.trim()}" 신규 생성
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>

                  {/* 썸네일 파일 업로드 폼 */}
                  <div className="space-y-1">
                    <label className="text-xs text-slate-500 font-bold block">상품 대표 썸네일 이미지</label>
                    <div className="flex items-center gap-4 min-w-0">
                      <input
                        type="file"
                        accept="image/*"
                        ref={thumbnailInputRef}
                        onChange={e => {
                          setThumbnailFile(e.target.files?.[0] || null);
                          setExistingThumbnail(null);
                        }}
                        className="block w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border file:border-indigo-200 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 file:shadow-sm transition-all cursor-pointer"
                      />
                      {thumbnailFile ? (
                        <div className="flex items-center gap-1.5 shrink-0 bg-slate-50 p-1 rounded-xl border border-indigo-100">
                          <img
                            src={URL.createObjectURL(thumbnailFile)}
                            alt="신규 대표 썸네일 미리보기"
                            className="w-10 h-10 rounded border border-indigo-200 object-cover bg-slate-50 shadow-xs"
                            onLoad={(e) => {
                              URL.revokeObjectURL((e.target as HTMLImageElement).src);
                            }}
                          />
                          <span className="text-[10px] text-indigo-600 font-bold max-w-[100px] truncate" title={thumbnailFile.name}>
                            {thumbnailFile.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setThumbnailFile(null);
                              if (thumbnailInputRef.current) thumbnailInputRef.current.value = '';
                            }}
                            className="text-gray-400 hover:text-red-500 p-0.5 rounded-full hover:bg-gray-100 transition shrink-0"
                            title="신규 파일 삭제"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : existingThumbnail ? (
                        <div className="flex items-center gap-1.5 shrink-0 bg-slate-50 p-1 rounded-xl border border-slate-200">
                          <span className="text-[10px] text-slate-400 shrink-0 whitespace-nowrap">기존:</span>
                          <img 
                            src={getImageUrl(existingThumbnail)} 
                            alt="" 
                            className="w-10 h-10 rounded border border-slate-200 object-cover bg-slate-50"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setExistingThumbnail(null);
                            }}
                            className="text-gray-400 hover:text-red-500 p-0.5 rounded-full hover:bg-gray-100 transition shrink-0"
                            title="기존 썸네일 삭제"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>


                  {/* 설명란 다중 이미지 파일 업로드 폼 */}
                  <div className="space-y-2">
                    <label className="text-xs text-slate-500 font-bold block">상품 상세 설명 이미지 목록 (하나씩 추가 및 순서 조작 가능)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const selected = e.target.files?.[0];
                          if (selected) {
                            setDetailImageFiles(prev => [...prev, selected]);
                            e.target.value = '';
                          }
                        }}
                        className="block w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border file:border-emerald-200 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 file:shadow-sm transition-all cursor-pointer"
                      />
                    </div>
                    
                    {detailImageFiles.length > 0 ? (
                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
                        <span className="text-[10px] font-bold text-slate-500 block">설정된 상세 이미지 ({detailImageFiles.length}장) - 💡 이미지 아이콘 클릭 시 미리보기 토글:</span>
                        <div className="flex flex-col gap-1.5 p-1 max-h-48 overflow-y-auto custom-scrollbar">
                          {detailImageFiles.map((file, idx) => (
                            <DetailImagePreviewItem 
                              key={`${file.name}-${idx}`}
                              file={file}
                              index={idx}
                              totalCount={detailImageFiles.length}
                              onMove={handleMoveDetailImage}
                              onRemove={handleRemoveDetailImage}
                              currentPreviewedFile={hoveredFile}
                              onPreviewClick={handlePreviewClick}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <label className="text-xs text-slate-400 font-medium block">텍스트 본문 설명 (설명 이미지가 없을 때만 적용됨)</label>
                        <textarea
                          value={prodContent}
                          onChange={e => setProdContent(e.target.value)}
                          placeholder="상세 텍스트 설명 입력..."
                          className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white h-16 resize-none focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}
              </div>

              <div className="p-4 border-t border-slate-100 flex gap-2 bg-slate-50 rounded-b-2xl w-full flex-shrink-0">
                <button
                  type="submit"
                  disabled={loadingDetail}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition-colors shadow-sm disabled:cursor-not-allowed flex items-center justify-center text-center"
                >
                  {editingProduct ? '수정 저장' : '등록 저장'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-6 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center text-center"
                >
                  닫기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* 이미지 고화질 전역 미리보기 팝업 조립 (모달창 우측 사이드 정렬) */}
      {hoveredFile && (
        <div 
          style={{ left: 'calc(50% + 41px)' }}
          className="fixed top-1/2 -translate-y-1/2 z-[9999] transition-all duration-300 ease-out animate-fade-in pointer-events-auto"
        >
          <div className="bg-white border border-slate-200/80 p-3 rounded-3xl shadow-2xl w-[450px] h-[90vh] max-h-[90vh] flex flex-col items-center justify-center bg-white/95 backdrop-blur-[1px] relative">
            <button
              type="button"
              onClick={() => {
                setHoveredFile(null);
                setHasPreviewOpened(false);
              }}
              className="absolute top-4 right-4 p-1.5 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-all cursor-pointer z-50 bg-white border border-slate-100 shadow-xs"
              title="미리보기 닫기"
            >
              <X size={14} />
            </button>
            <div className="flex-1 w-full overflow-hidden flex items-center justify-center p-2 mt-4">
              <ImageViewerForPreview file={hoveredFile} />
            </div>
            <div className="text-[10px] font-bold text-slate-500 mt-1 truncate max-w-[420px] px-2 pointer-events-none">
              {typeof hoveredFile === 'string' ? hoveredFile : (hoveredFile as any).name}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
