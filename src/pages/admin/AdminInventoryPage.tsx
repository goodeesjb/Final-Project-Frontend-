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


export default function AdminInventoryPage() {
  // --- 공유 상태 ---
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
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

  // 콘솔 로그 상태
  const [logs, setLogs] = useState<{ id: string; time: string; type: 'info' | 'success' | 'error'; message: string }[]>([]);


  // --- 로그 기록 함수 ---
  const addLog = (type: 'info' | 'success' | 'error', message: string) => {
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

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-6 text-slate-800 font-sans">
      {/* 1. 상단 헤더 */}
<header className="mb-6 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm select-none animate-fade-in flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
  <div className="flex items-center gap-3">
    <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-200">
      <Package size={22} />
    </div>
    <div>
      <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-800">재고 및 상품 콘솔 플레이그라운드</h1>
      <p className="text-xs text-slate-400 font-medium">샌드박스 고속 테스트 & 데이터 라이브 이관 모니터링</p>
    </div>
  </div>
  
  <div className="flex gap-2">
    <button
      onClick={() => {
        setTestReviewMode('create');
        setShowTestReviewModal(true);
      }}
      className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white rounded-xl text-xs font-bold shadow-md shadow-amber-200 transition-all active:scale-95 flex items-center gap-1.5"
    >
      <span>📝 리뷰 등록 모달</span>
    </button>
    <button
      onClick={() => {
        setTestReviewMode('update');
        setShowTestReviewModal(true);
      }}
      className="px-3.5 py-2 bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-200 transition-all active:scale-95 flex items-center gap-1.5"
    >
      <span>✏️ 리뷰 수정 모달</span>
    </button>
  </div>
</header>


      {/* 2. 3단 분할 레이아웃 그리드 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* 1단: 상품 목록 */}
        <ProductListStep 
          selectedProduct={selectedProduct}
          setSelectedProduct={setSelectedProduct}
          categoryList={categoryList}
          vendorList={vendorList}
          addLog={addLog}
          refreshTrigger={refreshTrigger}
          onOpenVendorModal={() => setShowVendorModal(true)}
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

        {/* 3단: 독립 이관 재고 배치 관리 컬럼 조립 (Features) */}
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
        <div className="flex justify-between items-center mb-3 pb-2.5 border-b border-slate-800 select-none">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
            <h3 className="text-xs font-black text-slate-200 tracking-wider">이관 데이터 및 API 통신 모니터 (최대 50개)</h3>
          </div>
          <button
            onClick={() => setLogs([])}
            className="text-[10px] font-bold text-slate-500 hover:text-slate-300 transition-colors uppercase tracking-wider"
          >
            Clear Console
          </button>
        </div>
        <div className="h-28 overflow-y-auto font-mono text-[10px] leading-relaxed space-y-1 pr-1 custom-scrollbar text-left">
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

