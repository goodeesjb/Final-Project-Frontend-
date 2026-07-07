import React, { useState, useEffect } from 'react';
import { RefreshCw, Package, Building2 } from 'lucide-react';
import { fetchCategoryList } from '../../features/category/api/category';
import { fetchVendorList } from '../../features/vendor/api/vendor';
import type { Product, Vendor, Category } from '../../types';

// 새로 격리 및 분리한 컴포넌트, 훅 임포트
import { VendorManagementModal } from '../../features/vendor/components/VendorManagementModal';
import { InventoryColumn } from '../../features/inventory/components/InventoryColumn';
import { ProductListStep } from '../../features/product/components/ProductListStep';
import { OptionListStep } from '../../features/product/components/OptionListStep';
import { useOptionList } from '../../features/product/hooks/useOptionList';
import { Tooltip } from '../../components/ui/tooltip';
import { ReviewWriteModal } from '../../features/product/components/ReviewWriteModal';


interface AdminInventoryPageProps {
  lowStockLink?: { productId: number; productOptionId: number | null } | null;
  clearLowStockLink?: () => void;
}

export default function AdminInventoryPage({ lowStockLink, clearLowStockLink }: AdminInventoryPageProps) {
  // --- 공유 상태 ---
  const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
  const [selectedOption, setSelectedOption] = useState<any | null>(null);

  // 마스터 데이터
  const [categoryList, setCategoryList] = useState<Category[]>([]);
  const [vendorList, setVendorList] = useState<Vendor[]>([]);

  // 1, 2단계 컴포넌트 강제 리로드 트리거 (재고 변동 동기화용)
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // --- 업체 관리 모달 상태 ---
  const [showVendorModal, setShowVendorModal] = useState(false);

  // --- 리뷰 테스트 모달 상태 ---
  const [showTestReviewModal, setShowTestReviewModal] = useState(false);
  const [testReviewMode, setTestReviewMode] = useState<'create' | 'update'>('create');

  // 콘솔 펼침/접기 상태 (기본값: false, 즉 접힘)
  const [showConsole, setShowConsole] = useState(false);

  // 콘솔 로그 상태
  const [logs, setLogs] = useState<{ id: string; time: string; type: 'info' | 'success' | 'error' | 'warning'; message: string }[]>([]);


  // --- 로그 기록 함수 ---
  const addLog = (type: 'info' | 'success' | 'error' | 'warning', message: string) => {
    const time = new Date().toLocaleTimeString('ko-KR', { hour12: false });
    
    // 에러 발생 시 공통 경고창(alert)을 실행하여 관리자에게 명시적으로 알림
    if (type === 'error') {
      alert(`[오류 발생]\n${message}`);
    }

    setLogs(prev => [
      { id: Math.random().toString(), time, type, message },
      ...prev.slice(0, 49)
    ]);
  };

  // --- 마스터 데이터 로드 ---
  const loadMasterData = async () => {
    try {
      const categories = await fetchCategoryList();
      setCategoryList(categories);
      const vendors = await fetchVendorList(1);
      setVendorList(vendors);
      addLog('success', '마스터 데이터(카테고리/업체) 로드 완료.');
    } catch (err: any) {
      addLog('error', `마스터 데이터 로드 실패: ${err.message}`);
    }
  };

  useEffect(() => {
    loadMasterData();
  }, []);

  // 재고 변동 후 상품/옵션 화면 재고 뱃지 실시간 동기화 헬퍼
  const refreshStockStatus = () => {
    setRefreshTrigger(prev => prev + 1);
    addLog('info', '화면 재고 및 입고 데이터 실시간 동기화 트리거됨.');
  };

  // 2단계 옵션 목록 관리 훅 호출 (3단계와의 공유를 위해 부모단에서 중앙화)
  const optionListProps = useOptionList(
    selectedProduct,
    selectedOption,
    setSelectedOption,
    addLog,
    refreshTrigger,
    refreshStockStatus
  );

  // 💡 [추가] 대시보드 재고부족 링크 클릭 시 해당 옵션 자동 선택 및 포커싱 이펙트
  useEffect(() => {
    if (lowStockLink && optionListProps.options && optionListProps.options.length > 0) {
      const foundOption = optionListProps.options.find(
        (opt: any) => opt.productOptionId === lowStockLink.productOptionId
      );
      if (foundOption) {
        setSelectedOption(foundOption);
        addLog('success', `[재고부족 링크 연동] 옵션 '${foundOption.optionName}' 자동 활성화 완료.`);
        // 이 링크 포커싱 바인딩이 완수되었으므로 부모 상태를 지웁니다.
        if (clearLowStockLink) {
          clearLowStockLink();
        }
      }
    }
  }, [lowStockLink, optionListProps.options, clearLowStockLink]);

  return (
    <div className="w-full text-slate-800 font-sans">
      <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-2.5">
        <h2 className="text-xl font-bold text-slate-800">상품 관리</h2>
      </div>

      {/* 2. 3단 분할 레이아웃 그리드 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full">
        {/* 1단: 상품 목록 */}
        <ProductListStep 
          selectedProduct={selectedProduct}
          setSelectedProduct={setSelectedProduct}
          categoryList={categoryList}
          vendorList={vendorList}
          addLog={addLog}
          refreshTrigger={refreshTrigger}
          onOpenVendorModal={() => setShowVendorModal(true)}
          lowStockLink={lowStockLink}
        />

        {/* 2단: 옵션 목록 (하위 속성 & CRUD) */}
        <OptionListStep 
          selectedProduct={selectedProduct}
          selectedOption={selectedOption}
          setSelectedOption={setSelectedOption}
          addLog={addLog}
          refreshTrigger={refreshTrigger}
          refreshStockStatus={refreshStockStatus}
          {...optionListProps}
        />

        {/* 3단: 독립 이관 재고 배치 관리 컬립 조립 (Features) */}
        <InventoryColumn 
          selectedProduct={selectedProduct}
          selectedOption={selectedOption}
          options={optionListProps.options}
          refreshStockStatus={refreshStockStatus}
          addLog={addLog}
        />
      </div>

      {/* 3. 하단 모니터링 로그 콘솔 */}
      <footer className="mt-6 bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl p-5 overflow-hidden">
        <div className="flex justify-between items-center select-none cursor-pointer" onClick={() => setShowConsole(!showConsole)}>
          <div className="flex items-center gap-2">
            <div className={`w-2.5 h-2.5 rounded-full bg-emerald-500 ${showConsole ? 'animate-ping' : ''}`} />
            <h3 className="text-xs font-black text-slate-200 tracking-wider">데이터 및 API 통신 모니터 (최대 50개)</h3>
          </div>
          <div className="flex items-center gap-3">
            {showConsole && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setLogs([]);
                }}
                className="text-[10px] font-bold text-slate-500 hover:text-slate-350 transition-colors uppercase tracking-wider"
              >
                Clear Console
              </button>
            )}
            <span className="text-slate-500 hover:text-slate-300 text-[10px] font-bold transition-colors">
              {showConsole ? '접기 ▲' : '펼치기 ▼'}
            </span>
          </div>
        </div>
        
        {showConsole && (
          <div className="h-28 overflow-y-auto font-mono text-[10px] leading-relaxed space-y-1 pr-1 custom-scrollbar text-left mt-3 pt-2.5 border-t border-slate-800 animate-fade-in">
            {logs.length === 0 ? (
              <div className="text-slate-600 italic py-8 text-center select-none">No api traffic captured yet. Interact with the sandbox.</div>
            ) : (
              logs.map(log => (
                <div key={log.id} className="flex gap-2.5 border-b border-slate-800/40 pb-1 last:border-0">
                  <span className="text-slate-500 select-none">{log.time}</span>
                  <span className={`font-bold select-none uppercase tracking-wider ${
                    log.type === 'success' ? 'text-emerald-400' :
                    log.type === 'error' ? 'text-rose-400' : 'text-sky-400'
                  }`}>[{log.type}]</span>
                  <span className={
                    log.type === 'success' ? 'text-emerald-300/90' :
                    log.type === 'error' ? 'text-rose-300/90' : 'text-slate-300/90'
                  }>{log.message}</span>
                </div>
              ))
            )}
          </div>
        )}
      </footer>

      {/* 업체 관리 모달 팝업 */}
      <VendorManagementModal 
        isOpen={showVendorModal}
        onClose={() => setShowVendorModal(false)}
        addLog={addLog}
      />

      {/* 임시 리뷰 테스트 모달 팝업 */}
      <ReviewWriteModal
        isOpen={showTestReviewModal}
        onClose={() => setShowTestReviewModal(false)}
        productId={1}
        productName="테스트용 꿀귤 상품"
        productThumbnail="uploads/귤_2e0bb814-b610-437e-a9f5-a9d89afe2b62.jpg"
        orderSeq={testReviewMode === 'create' ? 12345 : undefined}
        reviewId={testReviewMode === 'update' ? 999 : undefined}
        initialData={testReviewMode === 'update' ? { rating: 4.5, content: '수정 테스트용 만족도 최고 귤입니다!' } : undefined}
        onSubmitSuccess={() => {
          addLog('success', `[테스트] 리뷰 모달 데이터 전송 성공! Mode: ${testReviewMode}`);
          setShowTestReviewModal(false);
        }}
      />
    </div>
  );
}

