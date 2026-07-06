import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { createInventory } from '../api/inventory';
import type { ProductOption } from '../../product/api/product';

interface BatchCreateFormProps {
  selectedOption: ProductOption;
  onSuccess: () => void;
  onCancel: () => void;
  addLog?: (type: 'info' | 'success' | 'error', message: string) => void;
}

export const BatchCreateForm: React.FC<BatchCreateFormProps> = ({
  selectedOption,
  onSuccess,
  onCancel,
  addLog,
}) => {
  const [regQty, setRegQty] = useState('');
  const [regSafetyQty, setRegSafetyQty] = useState('0');
  const [regExpDate, setRegExpDate] = useState('');
  const [loading, setLoading] = useState(false);

  const logHelper = (type: 'info' | 'success' | 'error', message: string) => {
    if (addLog) {
      addLog(type, message);
    } else {
      console.log(`[${type.toUpperCase()}] ${message}`);
    }
  };

  const handleCreateBatch = async () => {
    const qty = Number(regQty);
    const safetyQty = Number(regSafetyQty);
    
    if (isNaN(qty) || qty < 0) {
      alert('올바른 수량을 입력하십시오.');
      return;
    }
    if (isNaN(safetyQty) || safetyQty < 0) {
      alert('올바른 안전재고 수량을 입력하십시오.');
      return;
    }

    setLoading(false);
    logHelper('info', `옵션 ID ${selectedOption.productOptionId} 신규 배치 등록 중...`);
    try {
      await createInventory({
        productOptionId: selectedOption.productOptionId,
        stockQuantity: qty,
        safetyQuantity: safetyQty,
        expirationDate: regExpDate.trim() || null
      });
      logHelper('success', `신규 재고 배치 등록 완료.`);
      setRegQty('');
      setRegExpDate('');
      onSuccess();
    } catch (err: any) {
      logHelper('error', `배치 등록 실패: ${err.message}`);
    }
  };

  return (
    <div className="bg-amber-50/20 p-3 rounded-xl border border-amber-100/50 space-y-2 mt-auto">
      <div className="text-[11px] font-bold text-slate-600 flex items-center justify-between border-b border-slate-200 pb-1 select-none">
        <span className="flex items-center gap-1">
          <Plus size={12} />
          <span>신규 배치 입고 등록 ({selectedOption.optionName})</span>
        </span>
        <button 
          onClick={onCancel}
          className="p-0.5 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded transition-colors"
          title="입고 폼 닫기 (옵션 선택 해제)"
        >
          <X size={12} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-[9px] text-slate-400 font-semibold block mb-0.5">입고수량</label>
          <input
            type="number"
            placeholder="수량"
            value={regQty}
            onChange={e => setRegQty(e.target.value)}
            className="w-full border border-slate-200 p-1 rounded text-xs focus:ring-1 focus:ring-amber-500 bg-white"
          />
        </div>
        <div>
          <label className="text-[9px] text-slate-400 font-semibold block mb-0.5">안전재고</label>
          <input
            type="number"
            placeholder="안전재고"
            value={regSafetyQty}
            onChange={e => setRegSafetyQty(e.target.value)}
            className="w-full border border-slate-200 p-1 rounded text-xs focus:ring-1 focus:ring-amber-500 bg-white"
          />
        </div>
      </div>
      <div>
        <label className="text-[9px] text-slate-400 font-semibold block mb-0.5">유통기한</label>
        <input
          type="date"
          value={regExpDate}
          onChange={e => setRegExpDate(e.target.value)}
          className="w-full border border-slate-200 p-1 rounded text-xs focus:ring-1 focus:ring-amber-500 bg-white"
        />
      </div>
      <button
        onClick={handleCreateBatch}
        disabled={loading}
        className="w-full py-1.5 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
      >
        입고 실행
      </button>
    </div>
  );
};

export default BatchCreateForm;
