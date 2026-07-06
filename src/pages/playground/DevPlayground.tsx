import React, { useState } from 'react';
import TagPlayground from './TagPlayground';
import VendorPlayground from './VendorPlayground';
import ProductPlayground from './ProductPlayground';
import ReleasePlayground from './ReleasePlayground';
import { CategoryConsole } from '../../features/category/components/CategoryConsole';
import IsolatedInventoryPlayground from './IsolatedInventoryPlayground';

type TabType = 'integrated' | 'tag' | 'vendor' | 'product' | 'release' | 'category';

export default function DevPlayground() {
  const [activeTab, setActiveTab] = useState<TabType>('integrated');

  const tabs = [
    { id: 'integrated', label: '🔄 통합 재고 및 상품 콘솔' },
    { id: 'tag', label: '🏷️ 태그' },
    { id: 'vendor', label: '🏢 업체' },
    { id: 'product', label: '🛍️ 상품' },
    { id: 'release', label: '🚚 출고' },
    { id: 'category', label: '🗂️ 카테고리' },
  ] as const;

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col gap-1.5 border-b border-slate-200 pb-4">
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">🛠️ Dev Playground (샌드박스)</h1>
          <p className="text-sm text-slate-500 font-medium">내 도메인의 프론트/API 기능을 Swagger 형태로 한눈에 테스트하고 실제 위치로 이관하십시오.</p>
        </header>

        {/* 탭 네비게이션 */}
        <nav className="flex flex-wrap gap-1.5 bg-slate-200/60 p-1.5 rounded-xl border border-slate-200">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[120px] py-2.5 text-sm font-bold rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-100'
                  : 'text-slate-505 hover:text-slate-900 hover:bg-white/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* 탭 내부 컴포넌트 렌더링 */}
        <main className="bg-slate-100/50 p-6 rounded-2xl border border-slate-200/80 min-h-[400px]">
          {activeTab === 'integrated' && <IsolatedInventoryPlayground />}
          {activeTab === 'tag' && <TagPlayground />}
          {activeTab === 'vendor' && <VendorPlayground />}
          {activeTab === 'product' && <ProductPlayground />}
          {activeTab === 'release' && <ReleasePlayground />}
          {activeTab === 'category' && <CategoryConsole />}
        </main>
      </div>
    </div>
  );
}
