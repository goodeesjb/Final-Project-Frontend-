import { useState } from 'react';

const CATEGORIES = [
  { key: '식품/농산물', emoji: '🥗' },
  { key: '패션의류', emoji: '👗' },
  { key: '뷰티', emoji: '💄' },
  { key: '생활/건강', emoji: '🏠' },
  { key: '가전/디지털', emoji: '📱' },
  { key: '스포츠', emoji: '⚽' },
  { key: '도서', emoji: '📚' },
  { key: '반려동물', emoji: '🐾' },
];

const PLACEHOLDER_ITEMS = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  name: `상품 ${i + 1}`,
  price: Math.floor(Math.random() * 80000 + 5000),
}));

export default function CategorySection() {
  const [active, setActive] = useState(CATEGORIES[0].key);

  return (
    <section className="max-w-[1200px] mx-auto px-5 py-10">
      <h2 className="text-xl font-bold text-slate-800 mb-5">카테고리</h2>

      {/* 탭 버튼 */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {CATEGORIES.map(cat => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setActive(cat.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors border
              ${active === cat.key
                ? 'bg-sky-500 text-white border-sky-500'
                : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-600'
              }`}
          >
            <span>{cat.emoji}</span>
            {cat.key}
          </button>
        ))}
      </div>

      {/* 구분선 */}
      <div className="border-t border-slate-100 mt-4 mb-6" />

      {/* 탭 콘텐츠 */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
        {PLACEHOLDER_ITEMS.map(item => (
          <div key={item.id} className="bg-white border border-slate-100 rounded-xl overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer">
            <div className="bg-slate-100 h-40 flex items-center justify-center text-slate-300 text-4xl">
              {CATEGORIES.find(c => c.key === active)?.emoji}
            </div>
            <div className="p-3">
              <p className="text-sm font-medium text-slate-700 truncate">{active} {item.name}</p>
              <p className="text-base font-bold text-slate-900 mt-1">{item.price.toLocaleString()}원</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
