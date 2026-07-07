import type { ProductOption } from '@/types';

interface Props {
  productName: string;
  options: ProductOption[];
  onConfirm: (option: ProductOption) => void;
  onClose: () => void;
}

export default function OptionSelectModal({ productName, options, onConfirm, onClose }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-sm rounded-t-2xl sm:rounded-2xl p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-slate-800 text-base truncate pr-2">{productName}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-xl leading-none">×</button>
        </div>
        <p className="text-xs text-slate-500 mb-3">옵션을 선택해주세요</p>
        <div className="flex flex-wrap gap-2">
          {options.map(opt => (
            <button
              key={opt.productOptionId}
              onClick={() => onConfirm(opt)}
              disabled={opt.optionStock <= 0}
              className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors
                ${opt.optionStock <= 0
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                  : 'border-sky-400 text-sky-600 hover:bg-sky-50 active:bg-sky-100'
                }`}
            >
              {opt.optionName}
              {opt.optionStock <= 0 && <span className="ml-1 text-xs">(품절)</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
