import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { fetchCategoryTreeUser } from '../api/category';
import type { Category } from '../../../types';

interface CategoryDropdownProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CategoryDropdown({ isOpen, onClose }: CategoryDropdownProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isOpen) return;
    fetchCategoryTreeUser()
      .then(data => {
        setCategories(data);
        if (data.length > 0 && !activeCategory) {
          setActiveCategory(data[0]);
        }
      })
      .catch(err => console.error('Failed to fetch categories:', err));
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div 
      className="absolute left-0 top-full mt-0 bg-white shadow-xl border border-slate-200/80 rounded-2xl overflow-hidden z-50 flex animate-fade-in Header-category-dropdown"
      style={{ width: '450px', height: '300px' }}
    >
      {/* Left Sidebar - 1단계 카테고리 */}
      <div className="w-2/5 bg-slate-50/50 border-r border-slate-100 p-2 overflow-y-auto">
        {categories.map(cat => (
          <button
            key={cat.categoryCode}
            onMouseEnter={() => setActiveCategory(cat)}
            onClick={() => {
              onClose();
              navigate(`/products?category=${cat.categoryCode}`);
            }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs font-semibold transition-all duration-150 ${
              activeCategory?.categoryCode === cat.categoryCode
                ? 'bg-sky-50 text-sky-600'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span>{cat.categoryName}</span>
            <span className="text-[10px] text-slate-400">→</span>
          </button>
        ))}
      </div>

      {/* Right Main Panel - 2단계 하위 카테고리 그리드 */}
      <div className="w-3/5 p-4 overflow-y-auto bg-white">
        <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3 pb-1 border-b border-slate-100">
          {activeCategory?.categoryName || '카테고리'}
        </h4>
        {activeCategory?.subCategory && activeCategory.subCategory.length > 0 ? (
          <div className="grid grid-cols-2 gap-1.5">
            {activeCategory.subCategory.map(sub => (
              <button
                key={sub.categoryCode}
                onClick={() => {
                  onClose();
                  navigate(`/products?category=${sub.categoryCode}`);
                }}
                className="px-3 py-2 rounded-lg text-left text-xs font-medium text-slate-600 hover:text-sky-600 hover:bg-sky-50/50 transition-colors border border-transparent hover:border-sky-100/50"
              >
                {sub.categoryName}
              </button>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-xs text-slate-400 font-medium">
            하위 카테고리가 없습니다.
          </div>
        )}
      </div>
    </div>
  );
}
