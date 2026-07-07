import { useState } from 'react';
import { LayoutGrid, ChevronDown, RefreshCw } from 'lucide-react';
import CategoryDropdown from '../../features/category/components/CategoryDropdown';

export default function IsolatedCategoryPlayground() {
  const [categoryOpen, setCategoryOpen] = useState(true); // 기본적으로 켜둠
  const [key, setKey] = useState(0); // 강제 리로드용

  return (
    <div className="min-h-screen bg-slate-100 p-8 flex flex-col items-center justify-start text-slate-800 font-sans">
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden flex flex-col p-6 space-y-6">
        
        {/* 헤더 타이틀 */}
        <div className="flex justify-between items-center border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <span className="p-1.5 bg-sky-50 text-sky-600 rounded-lg"><LayoutGrid size={20} /></span>
              카테고리 컴포넌트 격리 플레이그라운드
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Redis 캐시 및 dynamic 2단 호버 드롭다운 메뉴 격리 테스트 환경입니다.
            </p>
          </div>
          <button
            onClick={() => setKey(prev => prev + 1)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-bold transition-colors"
          >
            <RefreshCw size={12} />
            새로고침
          </button>
        </div>

        {/* 설명 영역 */}
        <div className="bg-sky-50/50 border border-sky-100/50 rounded-2xl p-4 text-xs text-sky-800 space-y-1">
          <p className="font-semibold">💡 조작 안내:</p>
          <ul className="list-disc pl-4 space-y-0.5 text-sky-700/80">
            <li>아래 네비게이션 모조 바의 <strong>[카테고리]</strong> 영역에 마우스를 올리거나 클릭하면 프리미엄 2단 드롭다운 패널이 노출됩니다.</li>
            <li>대분류 위를 마우스로 쓱 지나가면(Hover) 해당 대분류의 중분류(하위) 목록이 실시간으로 우측 패널에 갱신됩니다.</li>
            <li>패널 밖으로 마우스 포인터가 나가면 자동으로 드롭다운 메뉴가 닫힙니다.</li>
          </ul>
        </div>

        {/* 테스트 네비게이션 시뮬레이터 */}
        <div className="border border-slate-200 rounded-2xl p-6 bg-slate-50 flex items-start justify-start min-h-[420px] relative">
          <div 
            className="relative"
            onMouseEnter={() => setCategoryOpen(true)}
            onMouseLeave={() => setCategoryOpen(false)}
            key={key}
          >
            <button
              onClick={() => setCategoryOpen(v => !v)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-bold transition-all rounded-xl border ${
                categoryOpen
                  ? 'text-sky-600 border-sky-200 bg-sky-50 shadow-sm'
                  : 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50 hover:text-sky-600'
              }`}
            >
              <LayoutGrid size={16} />
              카테고리
              <ChevronDown size={14} className={`transition-transform duration-200 ${categoryOpen ? 'rotate-180 text-sky-500' : 'text-slate-400'}`} />
            </button>

            {/* 격리 렌더링용 Dropdown */}
            <CategoryDropdown isOpen={categoryOpen} onClose={() => setCategoryOpen(false)} />
          </div>
        </div>

        {/* 디버그 안내 */}
        <div className="text-[10px] text-slate-400 text-center pt-2">
          justmarket-front category feature | playground route: <code>/playground/category</code>
        </div>
      </div>
    </div>
  );
}
