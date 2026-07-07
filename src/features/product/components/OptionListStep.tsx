import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Layers, 
  X, 
  Edit, 
  Trash2, 
  RotateCcw, 
  ChevronRight, 
  Eye, 
  EyeOff, 
  Image as ImageIcon,
  Loader2,
  Package,
  FileImage,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

import { ImageViewerForPreview } from './ImagePreviewer';
import type { ProductOption } from '../api/product';
import type { Product } from '../../../types';
import { Tooltip } from '../../../components/ui/tooltip';
import { getImageUrl } from '../../../core/utils/image';


interface OptionListStepProps {
  selectedProduct: any | null;
  selectedOption: ProductOption | null;
  setSelectedOption: (opt: ProductOption | null) => void;
  addLog: (type: 'info' | 'success' | 'error', message: string) => void;
  refreshStockStatus: () => void;

  // 부모(대시보드)로부터 공유받는 useOptionList 상태 및 핸들러들
  options: ProductOption[];
  loadingOptions: boolean;
  optionFilterStatus: 1 | -1;
  setOptionFilterStatus: (v: 1 | -1) => void;
  showAddOptionForm: boolean;
  setShowAddOptionForm: (v: boolean) => void;
  newOptName: string;
  setNewOptName: (v: string) => void;
  newOptAddPrice: string;
  setNewOptAddPrice: (v: string) => void;
  newOptIsPromotion: boolean;
  setNewOptIsPromotion: (v: boolean) => void;
  newOptSafetyQuantity: string;
  setNewOptSafetyQuantity: (v: string) => void;
  editingOptId: number | null;
  setEditingOptId: (v: number | null) => void;
  editOptName: string;
  setEditOptName: (v: string) => void;
  editOptAddPrice: string;
  setEditOptAddPrice: (v: string) => void;
  editOptIsPromotion: boolean;
  setEditOptIsPromotion: (v: boolean) => void;
  editOptSafetyQuantity: string;
  setEditOptSafetyQuantity: (v: string) => void;
  handleCreateOption: () => void;
  handleUpdateOption: (optId: number) => void;
  handleDeleteOption: (optId: number, optName: string) => void;
  handleRestoreOption: (optId: number, optName: string) => void;
  refreshTrigger?: number;
}

export function OptionListStep({
  selectedProduct,
  selectedOption,
  setSelectedOption,
  addLog,
  refreshStockStatus,
  refreshTrigger,

  options,
  loadingOptions,
  optionFilterStatus,
  setOptionFilterStatus,
  showAddOptionForm,
  setShowAddOptionForm,
  newOptName,
  setNewOptName,
  newOptAddPrice,
  setNewOptAddPrice,
  newOptIsPromotion,
  setNewOptIsPromotion,
  newOptSafetyQuantity,
  setNewOptSafetyQuantity,
  editingOptId,
  setEditingOptId,
  editOptName,
  setEditOptName,
  editOptAddPrice,
  setEditOptAddPrice,
  editOptIsPromotion,
  setEditOptIsPromotion,
  editOptSafetyQuantity,
  setEditOptSafetyQuantity,
  handleCreateOption,
  handleUpdateOption,
  handleDeleteOption,
  handleRestoreOption
}: OptionListStepProps) {
  // 이미지 에러 대체 트래킹 상태
  const [selectedProductImageBroken, setSelectedProductImageBroken] = useState(false);
  // 고화질 이미지 전역 호버 상태 복원
  const [hoveredPreviewFile, setHoveredPreviewFile] = useState<File | string | null>(null);
  // 접이식 상품 정보 패널 상태 (기본값: true)
  const [isProductInfoCollapsed, setIsProductInfoCollapsed] = useState(true);

  // 선택된 상품 변경 시 이미지 에러 상태 초기화
  useEffect(() => {
    setSelectedProductImageBroken(false);
  }, [selectedProduct]);

  // 다중 이미지 및 텍스트 설명 렌더러 함수
  const renderProductContent = (content: string | null) => {
    if (!content) return <div className="text-xs text-slate-400 italic">상세 설명이 등록되지 않았습니다.</div>;

    const parts = content.split(',');
    const isImagesList = parts.every(part => {
      const trimmed = part.trim();
      return trimmed.match(/\.(jpeg|jpg|gif|png|webp|svg)$/i);
    });

    if (isImagesList && parts.length > 0) {
      return (
        <div className="space-y-1.5 mt-2">
          <span className="text-[10px] text-emerald-600 font-bold block flex items-center gap-1">
            <FileImage size={12} />
            <span>등록된 상세 이미지 ({parts.length}장)</span>
          </span>
          <div className="flex gap-2 overflow-x-auto p-2 bg-slate-50 border border-slate-100 rounded-xl custom-scrollbar">
            {parts.map((imgName, idx) => {
              const cleanedName = imgName.trim();
              return (
                <div 
                  key={idx} 
                  onMouseEnter={() => setHoveredPreviewFile(cleanedName)}
                  onMouseLeave={() => setHoveredPreviewFile(null)}
                  className="relative group flex-shrink-0 w-20 h-20 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm transition-all duration-300 hover:scale-105 hover:shadow-md cursor-zoom-in"
                >
                  <img 
                    src={getImageUrl(cleanedName)} 
                    alt={`Detail ${idx + 1}`} 
                    className="w-full h-full object-cover"
                    onError={(e) => {

                      e.currentTarget.src = 'https://placehold.co/150x150?text=No+Image';
                    }}
                  />
                  <div className="absolute top-1 left-1 bg-slate-900/60 backdrop-blur-[1px] text-white text-[8px] font-mono px-1 py-0.5 rounded font-bold">
                    {idx + 1}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="mt-1 bg-slate-50 border border-slate-150 p-2 rounded-xl text-xs text-slate-600 whitespace-pre-wrap max-h-32 overflow-y-auto custom-scrollbar">
        {content}
      </div>
    );
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[480px] lg:h-[calc(100vh-240px)] min-h-[450px]">
      <div className="flex justify-between items-center mb-4 select-none">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
            <Layers size={18} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm sm:text-base">2단계: 옵션 관리</h3>
            <p className="text-xs text-slate-400">옵션을 생성, 수정, 삭제 및 선택하십시오.</p>
          </div>
        </div>
        {selectedProduct && (
          <div className="flex gap-1.5 items-center">
            <Tooltip content={optionFilterStatus === 1 ? "삭제된 옵션 보기" : "판매중 옵션 보기"}>
              <button
                onClick={() => {
                  const nextStatus = optionFilterStatus === 1 ? -1 : 1;
                  setOptionFilterStatus(nextStatus);
                }}
                className={`p-2 rounded-lg border flex items-center justify-center w-9 h-9 transition-all shadow-sm ${
                  optionFilterStatus === 1
                    ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50' // ⚪ 평소 상태
                    : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'  // 🔴 삭제옵션 조회 상태 (-1)
                }`}
              >
                {optionFilterStatus === 1 ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </Tooltip>
            <Tooltip content={showAddOptionForm ? '옵션 추가 폼 닫기' : '새 옵션 추가'}>
              <button
                onClick={() => setShowAddOptionForm(!showAddOptionForm)}
                className={`p-2 border rounded-lg transition-all shadow-sm flex items-center justify-center w-9 h-9 ${
                  showAddOptionForm
                    ? 'bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-100'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100'
                }`}
              >
                {showAddOptionForm ? <X size={14} /> : <Plus size={14} />}
              </button>
            </Tooltip>
          </div>
        )}
      </div>

      {!selectedProduct ? (
        <div className="flex-1 border-2 border-dashed border-slate-100 rounded-2xl flex flex-col items-center justify-center text-slate-400 p-4 text-center">
          <Package size={32} className="text-slate-300 mb-2" />
          <p className="text-xs font-semibold">1단계에서 상품을 먼저 선택하십시오.</p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0 text-slate-800">
          <div className="bg-indigo-50/30 p-3 rounded-xl border border-indigo-100/50 mb-3 space-y-1.5 min-w-0">
            <div className="flex justify-between items-start min-w-0 w-full gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-indigo-600 font-bold block">선택한 상품</span>
                  <button
                    onClick={() => setIsProductInfoCollapsed(!isProductInfoCollapsed)}
                    className="p-0.5 hover:bg-slate-200/50 rounded transition-colors text-slate-500 hover:text-slate-700 flex items-center justify-center"
                    title={isProductInfoCollapsed ? "상품 상세 정보 보기" : "상품 상세 정보 접기"}
                  >
                    {isProductInfoCollapsed ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                  </button>
                </div>
                <span className="text-xs font-bold text-slate-700 block truncate">
                  {selectedProduct.productName}
                </span>
              </div>
              {selectedProduct.productThumbnail && !selectedProductImageBroken ? (
                <img 
                  src={getImageUrl(selectedProduct.productThumbnail)} 
                  alt="" 
                  className="w-10 h-10 rounded-lg object-cover border border-slate-200 shadow-sm shrink-0"
                  onError={() => setSelectedProductImageBroken(true)}

                />
              ) : selectedProduct.productThumbnail ? (
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500">
                    <ImageIcon size={16} />
                  </div>
                  <span className="text-[8px] text-amber-600 font-bold mt-0.5 leading-none">로드 실패</span>
                </div>
              ) : (
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-300 border border-slate-200">
                    <ImageIcon size={16} />
                  </div>
                  <span className="text-[8px] text-slate-400 font-medium mt-0.5 leading-none">이미지 없음</span>
                </div>
              )}
            </div>
            {!isProductInfoCollapsed && renderProductContent(selectedProduct.productContent)}

            {!isProductInfoCollapsed && selectedProduct.tags && selectedProduct.tags.length > 0 && (
              <div className="flex items-center gap-1 w-full overflow-hidden pt-1 border-t border-slate-200/50 min-w-0">
                <div className="truncate text-[9px] text-slate-500 font-semibold whitespace-nowrap w-full block">
                  {selectedProduct.tags.map((t: string) => `#${t}`).join(' ')}
                </div>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar mb-4">


            {loadingOptions ? (
              <div className="flex flex-col items-center justify-center h-full py-8 text-slate-400 gap-2">
                <Loader2 className="animate-spin text-emerald-500" size={24} />
                <span className="text-xs font-semibold">옵션 조회 중...</span>
              </div>
            ) : options.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs font-medium space-y-1">
                {optionFilterStatus === 1 ? (
                  <>
                    <p>등록된 상품 옵션이 없습니다.</p>
                    <button 
                      onClick={() => setOptionFilterStatus(-1)}
                      className="text-emerald-600 hover:text-emerald-800 font-bold underline"
                    >
                      삭제된 옵션 보기
                    </button>
                  </>
                ) : (
                  <>
                    <p>삭제된 옵션이 존재하지 않습니다.</p>
                    <button 
                      onClick={() => setOptionFilterStatus(1)}
                      className="text-emerald-600 hover:text-emerald-800 font-bold underline"
                    >
                      정상 옵션 보기
                    </button>
                  </>
                )}
              </div>
            ) : (
              options.map(opt => {
                const isSelected = selectedOption?.productOptionId === opt.productOptionId;
                const isSafetyStockShortage = opt.optionStock < opt.safetyQuantity;

                return (
                  <div
                    key={opt.productOptionId}
                    onClick={() => {
                      setSelectedOption(opt);
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex justify-between items-center group relative ${
                      isSelected
                        ? 'bg-emerald-50/60 border-emerald-500/50 shadow-sm ring-1 ring-emerald-500/20'
                        : opt.isDeleted
                          ? 'border-slate-200 bg-slate-100 opacity-60'
                          : isSafetyStockShortage
                            ? 'border-amber-200 bg-amber-50/30 hover:bg-amber-50 hover:border-amber-300'
                            : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`font-bold text-xs sm:text-sm ${opt.isDeleted ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                          {opt.optionName}
                        </span>
                        <span className="text-[8px] text-slate-400/80 tracking-wider font-mono">SKU:{opt.skuCode}</span>
                        {opt.isPromotion && (
                          <span className="px-1.5 py-0.5 bg-rose-50 border border-rose-200 text-rose-600 rounded text-[9px] font-bold">
                            프로모션
                          </span>
                        )}
                        {opt.isDeleted && (
                          <span className="px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded text-[9px] font-bold">
                            삭제됨
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1.5 text-[10px] text-slate-400 items-center">
                        <span>추가금액: {opt.additionalPrice.toLocaleString()}원</span>
                        <span className="text-slate-300">|</span>
                        <span className={`font-semibold ${opt.optionStock <= 0 ? 'text-rose-500' : 'text-emerald-600'}`}>재고: {opt.optionStock}개</span>
                        <span className="text-slate-300">|</span>
                        <span className={isSafetyStockShortage ? 'text-rose-500 font-bold flex items-center gap-1' : ''}>
                          안전재고: {opt.safetyQuantity}개
                          {isSafetyStockShortage && (
                            <span className="px-1 py-0.5 bg-rose-50 border border-rose-100 text-rose-600 rounded-[4px] text-[8px] font-extrabold animate-pulse">
                              ⚠️ 재고부족
                            </span>
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      {!opt.isDeleted ? (
                        <div className="hidden group-hover:flex gap-1 absolute right-8 top-1/2 -translate-y-1/2 z-10">
                          <Tooltip content="옵션 수정">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingOptId(opt.productOptionId);
                                setEditOptName(opt.optionName);
                                setEditOptAddPrice(String(opt.additionalPrice));
                                setEditOptIsPromotion(opt.isPromotion);
                                setEditOptSafetyQuantity(String(opt.safetyQuantity));
                              }}
                              className="p-1 text-slate-400 hover:text-amber-600 transition-colors flex items-center justify-center"
                            >
                              <Edit size={13} />
                            </button>
                          </Tooltip>
                          <Tooltip content="옵션 삭제">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteOption(opt.productOptionId, opt.optionName);
                              }}
                              className="p-1 text-slate-400 hover:text-rose-600 transition-colors flex items-center justify-center"
                            >
                              <Trash2 size={13} />
                            </button>
                          </Tooltip>
                        </div>
                      ) : (
                        <div className="hidden group-hover:flex gap-1 absolute right-8 top-1/2 -translate-y-1/2 z-10">
                          <Tooltip content="삭제된 옵션 판매 복구">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRestoreOption(opt.productOptionId, opt.optionName);
                              }}
                              className="p-1 text-slate-400 hover:text-emerald-600 transition-colors flex items-center justify-center"
                            >
                              <RotateCcw size={13} />
                            </button>
                          </Tooltip>
                        </div>
                      )}
                      <ChevronRight size={14} className={isSelected ? 'text-emerald-600' : 'text-slate-400'} />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* 인라인 옵션 생성 폼 */}
          {showAddOptionForm && (
            <div className="bg-emerald-50/20 p-3 rounded-xl border border-emerald-100/50 space-y-2 mt-auto">
              <div className="text-[11px] font-bold text-slate-600 flex items-center justify-between border-b border-slate-200 pb-1 select-none">
                <span className="flex items-center gap-1">
                  <Plus size={12} className="text-emerald-600" />
                  <span>새 상품 옵션 추가</span>
                </span>
                <button 
                  onClick={() => setShowAddOptionForm(false)}
                  className="p-0.5 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded transition-colors"
                  title="옵션 폼 닫기"
                >
                  <X size={12} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] text-slate-400 font-semibold block mb-0.5">옵션명 *</label>
                  <input
                    type="text"
                    placeholder="예: 박스 포장 등"
                    value={newOptName}
                    onChange={e => setNewOptName(e.target.value)}
                    className="w-full border border-slate-200 p-1 rounded text-xs focus:ring-1 focus:ring-emerald-500 bg-white"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-400 font-semibold block mb-0.5">추가금액 (원)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={newOptAddPrice}
                    onChange={e => setNewOptAddPrice(e.target.value)}
                    className="w-full border border-slate-200 p-1 rounded text-xs focus:ring-1 focus:ring-emerald-500 bg-white"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-[9px] text-slate-400 font-semibold block mb-0.5">안전재고 수량 (개)</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={newOptSafetyQuantity}
                    onChange={e => setNewOptSafetyQuantity(e.target.value)}
                    className="w-full border border-slate-200 p-1 rounded text-xs focus:ring-1 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="newIsPromoInline"
                  checked={newOptIsPromotion}
                  onChange={e => setNewOptIsPromotion(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5"
                />
                <label htmlFor="newIsPromoInline" className="text-[10px] text-slate-600 font-semibold cursor-pointer select-none">
                  할인/프로모션 적용 옵션 여부
                </label>
              </div>
              <button
                onClick={handleCreateOption}
                className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
              >
                옵션 등록
              </button>
            </div>
          )}
        </div>
      )}



      {/* 옵션 수정용 모달 */}
      {editingOptId !== null && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md flex flex-col overflow-hidden max-h-[90vh]">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5 font-sans">
                <Edit size={16} className="text-emerald-600" />
                <span>옵션 정보 수정</span>
              </h3>
              <button 
                onClick={() => setEditingOptId(null)}
                className="p-1 hover:bg-slate-200 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4 text-slate-800">
              <div className="space-y-1">
                <div className="flex items-baseline gap-2 select-none">
                  <label className="text-xs text-slate-500 font-bold">옵션명</label>
                  {options.find(opt => opt.productOptionId === editingOptId) && (
                    <span className="text-[8px] text-slate-400/80 tracking-wider font-mono">
                      {options.find(opt => opt.productOptionId === editingOptId)?.skuCode}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  placeholder="옵션명 입력"
                  value={editOptName}
                  onChange={e => setEditOptName(e.target.value)}
                  className="w-full border border-slate-200 p-2.5 rounded-xl text-xs bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-bold block">추가 금액 (원)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={editOptAddPrice}
                  onChange={e => setEditOptAddPrice(e.target.value)}
                  className="w-full border border-slate-200 p-2.5 rounded-xl text-xs bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 font-bold block">안전 재고 수량 (개)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={editOptSafetyQuantity}
                  onChange={e => setEditOptSafetyQuantity(e.target.value)}
                  className="w-full border border-slate-200 p-2.5 rounded-xl text-xs bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2 pt-1.5">
                <input
                  type="checkbox"
                  id="editIsPromo"
                  checked={editOptIsPromotion}
                  onChange={e => setEditOptIsPromotion(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                />
                <label htmlFor="editIsPromo" className="text-xs text-slate-600 font-semibold cursor-pointer select-none">
                  할인/프로모션 적용 옵션 여부
                </label>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 flex gap-2 bg-slate-50">
              <button
                onClick={() => handleUpdateOption(editingOptId)}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm flex items-center justify-center text-center"
              >
                수정 저장
              </button>
              <button
                onClick={() => setEditingOptId(null)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center text-center"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 이미지 고화질 전역 호버 미리보기 팝업 조립 (모달창 우측 사이드 정렬) */}
      {hoveredPreviewFile && (
        <div 
          className="fixed right-6 top-1/2 -translate-y-1/2 z-[9999] pointer-events-none transition-all duration-200"
        >
          <div className="bg-white border border-slate-200/80 p-3 rounded-3xl shadow-2xl w-[450px] h-[90vh] max-h-[90vh] flex flex-col items-center justify-center bg-white/95 backdrop-blur-[1px]">
            <div className="flex-1 w-full overflow-hidden flex items-center justify-center p-2">
              <ImageViewerForPreview file={hoveredPreviewFile} />
            </div>
            <div className="text-[10px] font-bold text-slate-500 mt-1 truncate max-w-[420px] px-2 pointer-events-none">
              {typeof hoveredPreviewFile === 'string' ? hoveredPreviewFile : (hoveredPreviewFile as any).name}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
