import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Database, 
  Eye, 
  EyeOff, 
  RefreshCw, 
  Loader2, 
  Calendar, 
  Edit, 
  ArrowLeftRight, 
  Trash2, 
  Plus, 
  X 
} from 'lucide-react';
import { 
  fetchInventoriesByOption, 
  createInventory, 
  updateInventoryBatch, 
  transferInventory 
} from '../api/inventory';
import type { ProductOption } from '../../../product/api/product';
import type { Product, Inventory, InventoryPage } from '../../../types';
import { Tooltip } from '../../../components/ui/tooltip';
import { BatchCreateForm } from './BatchCreateForm';

interface InventoryExtended extends Inventory {
  productOptionId?: number;
  optionName?: string;
  batchNo?: number;
  promotion?: boolean;
}

interface InventoryColumnProps {
  selectedProduct: Product | null;
  selectedOption: ProductOption | null;
  options: ProductOption[];
  refreshStockStatus: () => void;
  addLog?: (type: 'info' | 'success' | 'error', message: string) => void;
}

export const InventoryColumn: React.FC<InventoryColumnProps> = ({
  selectedProduct,
  selectedOption,
  options,
  refreshStockStatus,
  addLog,
}) => {
  const [batches, setBatches] = useState<InventoryExtended[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [stockFilterStatus, setStockFilterStatus] = useState<1 | -1>(1); // 1: 재고있음만, -1: 품절/소진만
  const [showAddBatchForm, setShowAddBatchForm] = useState(false);
  const prevOptionIdRef = useRef<number | null>(null);


  const [batchPage, setBatchPage] = useState<number>(0);
  const [batchTotalPages, setBatchTotalPages] = useState<number>(1);

  // 제어 상태 (수정 / 이체 타겟 활성화)
  const [activeControl, setActiveControl] = useState<{ inventoryId: number; type: 'edit' | 'transfer' } | null>(null);
  
  // 수정 폼 상태
  const [editQty, setEditQty] = useState<{[key: number]: string}>({});
  const [editSafetyQty, setEditSafetyQty] = useState<{[key: number]: string}>({});
  const [editExpDate, setEditExpDate] = useState<{[key: number]: string}>({});
  const [editChangeType, setEditChangeType] = useState<{[key: number]: 'IN' | 'OUT' | 'DIS' | 'ADJ'}>({});
  const [editNote, setEditNote] = useState<{[key: number]: string}>({});

  // 이체 폼 상태
  const [transTargetOptId, setTransTargetOptId] = useState<{[key: number]: string}>({});
  const [transQty, setTransQty] = useState<{[key: number]: string}>({});
  const [transNote, setTransNote] = useState<{[key: number]: string}>({});

  // (신규 배치 등록 폼 상태 삭제 - BatchCreateForm 컴포넌트로 독립화됨)

  const logHelper = (type: 'info' | 'success' | 'error', message: string) => {
    if (addLog) {
      addLog(type, message);
    } else {
      console.log(`[${type.toUpperCase()}] ${message}`);
    }
  };

  // 재고 배치 목록 조회
  const loadBatches = async (productOptionId: number, pageToLoad = batchPage, filterStatusToUse = stockFilterStatus) => {
    setLoadingBatches(true);
    setBatches([]);
    logHelper('info', `옵션 ID ${productOptionId} 재고 배치 목록 조회 시작... (페이지: ${pageToLoad}, 필터: ${filterStatusToUse === 1 ? 'ACTIVE' : 'INACTIVE'})`);
    try {
      const statusParam = filterStatusToUse === 1 ? 'ACTIVE' : 'INACTIVE';
      const pageData = await fetchInventoriesByOption(productOptionId, {
        page: pageToLoad,
        size: 10,
        status: statusParam
      });
      const content = pageData.content || [];
      setBatches(content);
      setBatchTotalPages(pageData.totalPages || 1);
      setActiveControl(null);
      logHelper('success', `재고 배치 ${content.length}개 로드 성공 (총 페이지: ${pageData.totalPages}).`);
      
      // 개별 폼 초기화
      const initialEditQty: any = {};
      const initialEditSafetyQty: any = {};
      const initialEditExpDate: any = {};
      const initialEditChangeType: any = {};
      const initialEditNote: any = {};
      
      content.forEach(b => {
        initialEditQty[b.inventoryId] = String(b.stockQuantity);
        initialEditSafetyQty[b.inventoryId] = String(b.safetyQuantity);
        initialEditExpDate[b.inventoryId] = b.expirationDate || '';
        initialEditChangeType[b.inventoryId] = 'ADJ';
        initialEditNote[b.inventoryId] = '';
      });
      
      setEditQty(initialEditQty);
      setEditSafetyQty(initialEditSafetyQty);
      setEditExpDate(initialEditExpDate);
      setEditChangeType(initialEditChangeType);
      setEditNote(initialEditNote);
    } catch (err: any) {
      logHelper('error', `재고 배치 로드 실패: ${err.message}`);
    } finally {
      setLoadingBatches(false);
    }
  };

  // selectedOption이 변경될 때 페이지 0으로 리셋
  useEffect(() => {
    if (selectedOption) {
      setBatchPage(0);
    }
  }, [selectedOption]);

  // selectedOption, batchPage, stockFilterStatus 변경 감지하여 데이터 로딩
  useEffect(() => {
    if (selectedOption) {
      loadBatches(selectedOption.productOptionId, batchPage, stockFilterStatus);
    } else {
      setBatches([]);
    }
  }, [selectedOption, batchPage, stockFilterStatus]);


  // (handleCreateBatch 삭제 - BatchCreateForm 컴포넌트로 독립화됨)

  // 특정 재고 배치 수정/조정
  const handleUpdateBatch = async (invId: number) => {
    const qty = Number(editQty[invId]);
    const safetyQty = Number(editSafetyQty[invId]);
    const type = editChangeType[invId] || 'ADJ';
    const note = editNote[invId] || '';

    if (isNaN(qty) || qty < 0) {
      alert('올바른 수량을 입력하십시오.');
      return;
    }
    if (isNaN(safetyQty) || safetyQty < 0) {
      alert('올바른 안전재고 수량을 입력하십시오.');
      return;
    }

    logHelper('info', `재고 ID ${invId} 조정 요청 중... (수량: ${qty}, 사유: ${type})`);
    try {
      await updateInventoryBatch(invId, {
        stockQuantity: qty,
        safetyQuantity: safetyQty,
        expirationDate: editExpDate[invId]?.trim() || null,
        changeType: type,
        note: note.trim() || '통합 테스트 페이지 조정'
      });
      logHelper('success', `재고 ID ${invId} 조정 완료.`);
      // 컨트롤 패널 닫기 및 갱신
      setActiveControl(null);
      if (selectedOption) {
        loadBatches(selectedOption.productOptionId);
        refreshStockStatus();
      }
    } catch (err: any) {
      logHelper('error', `재고 조정 실패: ${err.message}`);
    }
  };

  // 재고 폐기 (수량 0 & DIS 처리)
  const handleDisposeBatch = async (invId: number, currentQty: number) => {
    if (!confirm(`해당 배치(${invId})의 남은 재고 ${currentQty}개를 모두 폐기하시겠습니까?`)) return;
    
    logHelper('info', `재고 ID ${invId} 전량 폐기 처리 중...`);
    try {
      await updateInventoryBatch(invId, {
        stockQuantity: 0,
        safetyQuantity: 0,
        expirationDate: null,
        changeType: 'DIS',
        note: '통합 테스트 페이지 즉시 폐기'
      });
      logHelper('success', `재고 ID ${invId} 폐기 성공.`);
      if (selectedOption) {
        loadBatches(selectedOption.productOptionId);
        refreshStockStatus();
      }
    } catch (err: any) {
      logHelper('error', `폐기 실패: ${err.message}`);
    }
  };

  // 재고 이체
  const handleTransferBatch = async (invId: number) => {
    const targetOptId = Number(transTargetOptId[invId]);
    const qty = Number(transQty[invId]);
    const note = transNote[invId] || '';

    if (!targetOptId || isNaN(targetOptId)) {
      alert('이체 대상 옵션을 선택하십시오.');
      return;
    }
    if (isNaN(qty) || qty <= 0) {
      alert('올바른 이체 수량을 입력하십시오.');
      return;
    }

    logHelper('info', `재고 ID ${invId} -> 옵션 ID ${targetOptId} 이체 실행 중... (수량: ${qty})`);
    try {
      await transferInventory({
        sourceInventoryId: invId,
        targetProductOptionId: targetOptId,
        transferQuantity: qty,
        note: note.trim() || '통합 테스트 페이지 이체'
      });
      logHelper('success', `이체 완료.`);
      setActiveControl(null);
      
      // 리프레시
      if (selectedOption) {
        loadBatches(selectedOption.productOptionId);
        refreshStockStatus();
      }
    } catch (err: any) {
      logHelper('error', `이체 실패: ${err.message}`);
    }
  };

  // 옵션별 총재고 합계 계산
  const totalStock = selectedOption?.optionStock ?? 0;

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[calc(100vh-180px)] min-h-[550px] text-slate-800">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
            <Database size={18} />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm sm:text-base">3단계: 배치 제어</h3>
            <p className="text-xs text-slate-400">배치 목록 조회 및 제어입니다.</p>
          </div>
        </div>
        
        {/* 품절/폐기 토글 컨트롤 및 신규 배치 등록 토글 */}
        {selectedOption && (
          <div className="flex gap-1.5 items-center">
            <Tooltip content={stockFilterStatus === 1 ? '품절된 배치 보기' : '재고 있는 배치 보기'}>
              <button
                onClick={() => {
                  const nextStatus = stockFilterStatus === 1 ? -1 : 1;
                  setStockFilterStatus(nextStatus);
                  setBatchPage(0);
                }}
                className={`p-2 rounded-lg border flex items-center justify-center w-9 h-9 transition-all shadow-sm ${
                  stockFilterStatus === 1
                    ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50' // ⚪ 평소 상태
                    : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'  // 🔴 품절 조회 상태 (-1)
                }`}
              >
                {stockFilterStatus === 1 ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </Tooltip>
            
            <Tooltip content={showAddBatchForm ? '입고 폼 닫기' : '새 배치 입고 등록'}>
              <button
                onClick={() => setShowAddBatchForm(!showAddBatchForm)}
                className={`p-2 border rounded-lg transition-all shadow-sm flex items-center justify-center w-9 h-9 ${
                  showAddBatchForm
                    ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
                    : 'bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-100'
                }`}
              >
                {showAddBatchForm ? <X size={14} /> : <Plus size={14} />}
              </button>
            </Tooltip>
          </div>
        )}
      </div>

      {!selectedOption ? (
        <div className="flex-1 border-2 border-dashed border-slate-100 rounded-2xl flex flex-col items-center justify-center text-slate-400 p-4 text-center">
          <Database size={32} className="text-slate-300 mb-2" />
          <p className="text-xs font-semibold">2단계에서 옵션을 먼저 선택하십시오.</p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          {/* 선택된 옵션 헤더 영역 - 실시간 총재고 표시 */}
          <div className="bg-emerald-50/30 p-3 rounded-xl border border-emerald-100/50 mb-3 flex justify-between items-center">
            <div>
              <span className="text-[10px] text-emerald-600 font-bold block">선택한 옵션</span>
              <span className="text-xs font-bold text-slate-700">{selectedOption.optionName}</span>
            </div>
            
            <div className="text-right flex items-center gap-2">
              <div className="bg-white/80 border border-emerald-200 px-2.5 py-1 rounded-lg text-xs font-sans">
                <span className="text-[9px] text-slate-400 font-bold block leading-none mb-0.5">옵션 총재고</span>
                <strong className={`font-bold ${totalStock <= 0 ? 'text-rose-500' : 'text-emerald-700'}`}>
                  {totalStock <= 0 ? '품절 (0개)' : `${totalStock.toLocaleString()} 개`}
                </strong>
              </div>
              
              <Tooltip content="새로고침">
                <button
                  onClick={() => loadBatches(selectedOption.productOptionId)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-colors border border-slate-200 bg-white shadow-sm flex items-center justify-center w-9 h-9"
                >
                  <RefreshCw size={12} />
                </button>
              </Tooltip>
            </div>
          </div>

          {/* BatchCreateForm으로 이관됨 */}

          {/* 배치 리스트 */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">


            {loadingBatches ? (
              <div className="flex flex-col items-center justify-center h-full py-8 text-slate-400 gap-2">
                <Loader2 className="animate-spin text-amber-500" size={24} />
                <span className="text-xs font-semibold">재고 배치 데이터 조회 중...</span>
              </div>
            ) : batches.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs font-medium space-y-1">
                <p>표시할 재고 배치가 없습니다.</p>
                {stockFilterStatus === 1 ? (
                  <button 
                    onClick={() => {
                      const nextStatus = -1;
                      setStockFilterStatus(nextStatus);
                      setBatchPage(0);
                      loadBatches(selectedOption.productOptionId, 0, nextStatus);
                    }}
                    className="text-amber-600 hover:text-amber-800 font-bold underline"
                  >
                    품절/소진 배치 보기
                  </button>
                ) : (
                  <button 
                    onClick={() => {
                      const nextStatus = 1;
                      setStockFilterStatus(nextStatus);
                      setBatchPage(0);
                      loadBatches(selectedOption.productOptionId, 0, nextStatus);
                    }}
                    className="text-amber-600 hover:text-amber-800 font-bold underline"
                  >
                    정상 재고 목록 보기
                  </button>
                )}
              </div>
            ) : (
              batches.map(b => {
                const isEditOpen = activeControl?.inventoryId === b.inventoryId && activeControl.type === 'edit';
                const isTransferOpen = activeControl?.inventoryId === b.inventoryId && activeControl.type === 'transfer';
                const isZeroStock = b.stockQuantity === 0;
                const isExpired = b.expirationDate && b.expirationDate < new Date().toISOString().split('T')[0];
                
                // 현재 배치를 이체할 수 있는 타겟 옵션 필터링
                const targetOptions = options.filter(opt => opt.productOptionId !== selectedOption?.productOptionId);

                return (
                  <div
                    key={b.inventoryId}
                    className={`p-3 rounded-xl border space-y-2 transition-all ${
                      isZeroStock || isExpired
                        ? 'border-slate-200 bg-slate-100 opacity-60'
                        : 'border-slate-200 bg-slate-50/40'
                    }`}
                  >
                    {/* 기본 정보 표시 */}
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-800">
                            배치 ID: #{b.inventoryId}
                          </span>
                          {b.batchNo && (
                            <span className="text-[9px] px-1 bg-slate-200 text-slate-600 rounded">
                              원배치: #{b.batchNo}
                            </span>
                          )}
                          {isZeroStock ? (
                            <span className="px-1.5 py-0.5 bg-slate-200 border border-slate-300 text-slate-500 rounded text-[9px] font-extrabold">
                              품절/폐기됨
                            </span>
                          ) : isExpired ? (
                            <span className="px-1.5 py-0.5 bg-rose-100 text-rose-800 border border-rose-200 rounded text-[9px] font-extrabold animate-pulse">
                              만료/폐기 예정
                            </span>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap gap-x-2 text-[10px] text-slate-500 mt-0.5">
                          <span>현재재고: <strong className={isZeroStock ? 'text-slate-500' : 'text-slate-800'}>{b.stockQuantity}</strong>개</span>
                        </div>
                        {b.expirationDate && (
                          <div className="flex items-center gap-1 text-[9px] text-slate-400 mt-0.5">
                            <Calendar size={10} />
                            <span>유통기한: {b.expirationDate}</span>
                          </div>
                        )}
                      </div>

                      {/* 제어 버튼 */}
                      <div className="flex gap-1">
                        <Tooltip content="조정 / 수정">
                          <button
                            onClick={() => {
                              setActiveControl(prev =>
                                prev?.inventoryId === b.inventoryId && prev.type === 'edit'
                                  ? null
                                  : { inventoryId: b.inventoryId, type: 'edit' }
                              );
                            }}
                            className={`p-1 rounded-lg border transition-all flex items-center justify-center w-5 h-5 ${
                              isEditOpen
                                ? 'bg-amber-600 border-amber-600 text-white'
                                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <Edit size={10} />
                          </button>
                        </Tooltip>

                        <Tooltip content="재고 이체">
                          <button
                            onClick={() => {
                              if (isZeroStock || isExpired) return logHelper('error', '품절되었거나 유통기한이 만료된 배치는 이체할 수 없습니다.');
                              setActiveControl(prev =>
                                prev?.inventoryId === b.inventoryId && prev.type === 'transfer'
                                  ? null
                                  : { inventoryId: b.inventoryId, type: 'transfer' }
                              );
                              if (targetOptions.length > 0 && !transTargetOptId[b.inventoryId]) {
                                setTransTargetOptId(prev => ({
                                  ...prev,
                                  [b.inventoryId]: String(targetOptions[0].productOptionId)
                                }));
                              }
                            }}
                            disabled={isZeroStock}
                            className={`p-1 rounded-lg border transition-all flex items-center justify-center w-5 h-5 ${
                              isZeroStock
                                ? 'opacity-40 cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300'
                                : isTransferOpen
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            <ArrowLeftRight size={10} />
                          </button>
                        </Tooltip>

                        <Tooltip content="배치 전량 폐기">
                          <button
                            onClick={() => handleDisposeBatch(b.inventoryId, b.stockQuantity)}
                            disabled={isZeroStock}
                            className={`p-1 rounded-lg border transition-colors flex items-center justify-center w-5 h-5 ${
                              isZeroStock
                                ? 'opacity-40 cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300'
                                : 'border-slate-200 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600'
                            }`}
                          >
                            <Trash2 size={10} />
                          </button>
                        </Tooltip>
                      </div>
                    </div>

                    {/* 제어 폼: 수정/조정 패널 */}
                    {isEditOpen && (
                      <div 
                        ref={el => {
                          if (el) {
                            setTimeout(() => {
                              el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }, 80);
                          }
                        }}
                        className="bg-white p-2.5 rounded-lg border border-amber-200 space-y-2 mt-2"
                      >
                        <div className="text-[10px] font-bold text-amber-800">🛠️ 배치 재고 조정</div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="col-span-2">
                            <label className="text-[8px] text-slate-400 font-bold block">조정 수량</label>
                            <input
                              type="number"
                              value={editQty[b.inventoryId] || ''}
                              onChange={e => setEditQty(prev => ({ ...prev, [b.inventoryId]: e.target.value }))}
                              className="w-full border border-slate-200 p-1 rounded text-xs bg-white focus:ring-1 focus:ring-amber-500"
                            />
                          </div>
                          <div>
                            <label className="text-[8px] text-slate-400 font-bold block">변동 타입</label>
                            <select
                              value={editChangeType[b.inventoryId] || 'ADJ'}
                              onChange={e => setEditChangeType(prev => ({ ...prev, [b.inventoryId]: e.target.value as any }))}
                              className="w-full border border-slate-200 p-1 rounded text-xs bg-white focus:ring-1 focus:ring-amber-500"
                            >
                              <option value="ADJ">ADJ (수량조정)</option>
                              <option value="IN">IN (입고)</option>
                              <option value="OUT">OUT (출고)</option>
                              <option value="DIS">DIS (폐기)</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[8px] text-slate-400 font-bold block">유통기한</label>
                            <input
                              type="date"
                              value={editExpDate[b.inventoryId] || ''}
                              onChange={e => setEditExpDate(prev => ({ ...prev, [b.inventoryId]: e.target.value }))}
                              className="w-full border border-slate-200 p-1 rounded text-xs bg-white focus:ring-1 focus:ring-amber-500"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-[8px] text-slate-400 font-bold block">변동 사유 (비고)</label>
                          <input
                            type="text"
                            placeholder="예: 정기 재고 실사 반영"
                            value={editNote[b.inventoryId] || ''}
                            onChange={e => setEditNote(prev => ({ ...prev, [b.inventoryId]: e.target.value }))}
                            className="w-full border border-slate-200 p-1 rounded text-xs bg-white focus:ring-1 focus:ring-amber-500"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleUpdateBatch(b.inventoryId)}
                            className="flex-1 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-bold transition-colors"
                          >
                            조정 실행
                          </button>
                          <button
                            onClick={() => setActiveControl(null)}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[10px] font-bold transition-colors"
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 제어 폼: 재고 이체 패널 */}
                    {isTransferOpen && (
                      <div 
                        ref={el => {
                          if (el) {
                            setTimeout(() => {
                              el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }, 80);
                          }
                        }}
                        className="bg-white p-2.5 rounded-lg border border-indigo-200 space-y-2 mt-2"
                      >
                        <div className="text-[10px] font-bold text-indigo-800">🔄 옵션 간 재고 이체</div>
                        
                        {targetOptions.length === 0 ? (
                          <div className="p-2 bg-rose-50 border border-rose-100 rounded text-[10px] text-rose-600 font-semibold">
                            이체 가능한 대상 옵션이 없습니다.
                          </div>
                        ) : (
                          <>
                            <div>
                              <label className="text-[8px] text-slate-400 font-bold block mb-0.5">이체 대상 옵션 선택</label>
                              <select
                                value={transTargetOptId[b.inventoryId] || ''}
                                onChange={e => setTransTargetOptId(prev => ({ ...prev, [b.inventoryId]: e.target.value }))}
                                className="w-full border border-slate-200 p-1 rounded text-xs bg-white font-medium"
                              >
                                {targetOptions.map(opt => (
                                  <option key={opt.productOptionId} value={opt.productOptionId}>
                                    {opt.optionName} {opt.isPromotion ? '(프로모션)' : '(일반)'}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[8px] text-slate-400 font-bold block">이체 수량</label>
                                <input
                                  type="number"
                                  placeholder="수량"
                                  value={transQty[b.inventoryId] || ''}
                                  onChange={e => setTransQty(prev => ({ ...prev, [b.inventoryId]: e.target.value }))}
                                  className="w-full border border-slate-200 p-1 rounded text-xs bg-white"
                                />
                              </div>
                              <div>
                                <label className="text-[8px] text-slate-400 font-bold block">이체 사유</label>
                                <input
                                  type="text"
                                  placeholder="사유"
                                  value={transNote[b.inventoryId] || ''}
                                  onChange={e => setTransNote(prev => ({ ...prev, [b.inventoryId]: e.target.value }))}
                                  className="w-full border border-slate-200 p-1 rounded text-xs bg-white"
                                />
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleTransferBatch(b.inventoryId)}
                                className="flex-1 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[10px] font-bold transition-colors"
                              >
                                이체 실행
                              </button>
                              <button
                                onClick={() => setActiveControl(null)}
                                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[10px] font-bold transition-colors"
                              >
                                취소
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* 🔢 3단계: 숫자 버튼식 페이지네이션 내비게이션 */}
          {batchTotalPages > 1 && (
            <div className="flex justify-center items-center gap-1.5 py-3 border-t border-slate-100 bg-white select-none shrink-0">
              <button
                type="button"
                disabled={batchPage === 0}
                onClick={() => setBatchPage(batchPage - 1)}
                className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-all shadow-xs shrink-0 flex items-center justify-center w-8 h-8 font-bold"
                title="이전 페이지"
              >
                &lt;
              </button>
              
              <div className="flex gap-1 overflow-x-auto max-w-[200px] no-scrollbar">
                {Array.from({ length: batchTotalPages }).map((_, idx) => {
                  const isActive = batchPage === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setBatchPage(idx)}
                      className={`w-8 h-8 text-xs font-bold rounded-lg border transition-all ${
                        isActive
                          ? 'bg-amber-600 border-amber-600 text-white shadow-md shadow-amber-600/10'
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
                disabled={batchPage === batchTotalPages - 1}
                onClick={() => setBatchPage(batchPage + 1)}
                className="p-1 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-transparent transition-all shadow-xs shrink-0 flex items-center justify-center w-8 h-8 font-bold"
                title="다음 페이지"
              >
                &gt;
              </button>
            </div>
          )}

          {/* 신규 배치 입고 등록 폼 */}
          {selectedOption && showAddBatchForm && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <BatchCreateForm 
                selectedOption={selectedOption}
                onSuccess={() => {
                  refreshStockStatus();
                  setShowAddBatchForm(false);
                }}
                onCancel={() => setShowAddBatchForm(false)}
                addLog={addLog}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default InventoryColumn;
