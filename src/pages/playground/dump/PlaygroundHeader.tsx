import React from 'react';
import { Package, Building2, RefreshCw } from 'lucide-react';

interface PlaygroundHeaderProps {
  onShowVendorModal: () => void;
  onRefreshMasterData: () => void;
}

export function PlaygroundHeader({
  onShowVendorModal,
  onRefreshMasterData
}: PlaygroundHeaderProps) {
  return (
    <header className="flex justify-between items-center mb-6 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm select-none animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-md shadow-indigo-200">
          <Package size={22} />
        </div>
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-800">재고 및 상품 콘솔 플레이그라운드</h1>
          <p className="text-xs text-slate-400 font-medium">샌드박스 고속 테스트 & 데이터 라이브 이관 모니터링</p>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
        <button
          onClick={onShowVendorModal}
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-all border border-slate-200"
        >
          <Building2 size={14} />
          <span>업체 관리</span>
        </button>
        <button
          onClick={onRefreshMasterData}
          className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl border border-slate-200 transition-colors"
          title="마스터 데이터 리로드"
        >
          <RefreshCw size={14} />
        </button>
      </div>
    </header>
  );
}
