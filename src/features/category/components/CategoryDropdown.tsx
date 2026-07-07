import { useState, useEffect } from 'react';
import { ChevronRight } from 'lucide-react';
import { fetchCategoryTreeUser } from '../api/category';
import type { Category } from '../../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function CategoryDropdown({ isOpen, onClose }: Props) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchCategoryTreeUser()
        .then(data => {
          setCategories(data);
          if (data.length > 0) {
            setActiveCategory(data[0]);
          }
        })
        .catch(err => {
          console.error('카테고리 로드 실패:', err);
        });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    /* 1. 최상위 껍데기: 마우스 감지 영역을 위로 8px 확장 (bg-white를 제거하여 투명함) */
    <div 
      className="absolute top-full left-0 mt-[-8px] pt-[8px] w-[500px] z-50 animate-fade-in"
      onMouseLeave={onClose}
    >
      {/* 2. 내부 알맹이: 실제 디자인(배경색, 테두리, 그림자, 라운딩)이 적용되는 영역 */}
      <div className="w-full mt-[6px] bg-white rounded-2xl border border-slate-200 shadow-xl py-3 flex h-[350px] Header-category-dropdown overflow-hidden">
        
        {/* 왼쪽: 대분류 목록 */}
        <div className="w-[180px] border-r border-slate-100 overflow-y-auto px-2 space-y-1 custom-scrollbar">
          {categories.map(cat => (
            <button
              key={cat.categoryCode}
              onMouseEnter={() => setActiveCategory(cat)}
              onClick={() => {
                onClose();
                window.location.href = `/?category=${cat.categoryCode}`;
              }}
              className={`w-full text-left px-3 py-2.5 text-xs font-semibold rounded-xl transition-colors flex items-center justify-between group ${
                activeCategory?.categoryCode === cat.categoryCode
                  ? 'bg-sky-50 text-sky-600 font-bold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
              }`}
            >
              <span>{cat.categoryName}</span>
              <ChevronRight 
                size={12} 
                className={`transition-transform duration-150 ${
                  activeCategory?.categoryCode === cat.categoryCode 
                    ? 'translate-x-0.5 text-sky-500' 
                    : 'text-slate-300 group-hover:text-slate-400'
                }`}
              />
            </button>
          ))}
        </div>

        {/* 오른쪽: 중분류 목록 */}
        <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50 custom-scrollbar">
          {activeCategory ? (
            <div>
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">
                {activeCategory.categoryName}
              </h4>
              {activeCategory.subCategory && activeCategory.subCategory.length > 0 ? (
                <div className="flex flex-col gap-1">
                  {activeCategory.subCategory.map(sub => (
                    <button
                      key={sub.categoryCode}
                      onClick={() => {
                        onClose();
                        window.location.href = `/?category=${sub.categoryCode}`;
                      }}
                      className="text-left px-4 py-2 text-xs font-medium text-slate-600 hover:text-sky-600 hover:bg-white border border-transparent hover:border-slate-200 hover:shadow-sm rounded-xl transition-all"
                    >
                      {sub.categoryName}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-400 text-xs">
                  등록된 하위 카테고리가 없습니다.
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-xs">
              대분류를 선택해주십시오.
            </div>
          )}
        </div>

      </div>
    </div>
  );
}