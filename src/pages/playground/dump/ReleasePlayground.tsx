import React, { useState } from 'react';
import { simulateDecreaseStock } from '../../features/release/api/release';

export default function ReleasePlayground() {
  const [result, setResult] = useState<string>('대기 중...');
  
  // 입력 필드 State
  const [productId, setProductId] = useState<string>('');
  const [productOptionId, setProductOptionId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('');
  const [orderNo, setOrderNo] = useState<string>('');

  const formatOutput = (data: any) => {
    setResult(JSON.stringify(data, null, 2));
  };

  const handleError = (err: any) => {
    setResult(`Error: ${err.message || err}`);
  };

  const handleFIFORelease = async () => {
    const qtyNum = Number(quantity);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      alert('올바른 주문 수량을 입력하세요.');
      return;
    }

    setResult('임시 출고 시뮬레이션 요청 중...');
    try {
      const msg = await simulateDecreaseStock({
        productId: productId ? Number(productId) : undefined,
        productOptionId: productOptionId ? Number(productOptionId) : undefined,
        quantity: qtyNum,
        orderNo: orderNo.trim() || undefined
      });
      formatOutput({
        success: true,
        message: msg,
        details: {
          productId: productId ? Number(productId) : null,
          productOptionId: productOptionId ? Number(productOptionId) : null,
          quantity: qtyNum,
          orderNo: orderNo.trim() || '자동 생성'
        }
      });
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-800">🚚 Release (출고) Playground</h2>
      
      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
        <h3 className="font-semibold text-sm text-slate-600 border-b border-slate-100 pb-1.5">⚠️ [임시] 출고 및 재고 감산 시뮬레이터</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400 font-semibold">상품 ID (Product ID)</label>
            <input 
              type="number" 
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              placeholder="Product ID 입력 (옵션 ID 누락 시 폴백용)" 
              className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500" 
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400 font-semibold">상품 옵션 ID (Option ID)</label>
            <input 
              type="number" 
              value={productOptionId}
              onChange={(e) => setProductOptionId(e.target.value)}
              placeholder="Option ID 입력" 
              className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500" 
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400 font-semibold">차감 주문 수량</label>
            <input 
              type="number" 
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="주문 수량 입력" 
              className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500" 
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400 font-semibold">모의 주문번호 (임의)</label>
            <input 
              type="text" 
              value={orderNo}
              onChange={(e) => setOrderNo(e.target.value)}
              placeholder="미입력 시 자동 생성" 
              className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500" 
            />
          </div>
        </div>
        
        <div className="pt-2">
          <button 
            onClick={handleFIFORelease}
            className="w-full py-2.5 bg-rose-600 text-white rounded-lg text-xs hover:bg-rose-700 transition-colors font-semibold shadow-sm"
          >
            선입선출 출고 테스트 실행
          </button>
        </div>
      </div>

      <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-auto max-h-60 shadow-inner">
        <p className="text-slate-400 font-bold border-b border-slate-700 pb-1.5 mb-1.5 flex justify-between items-center">
          <span>CONSOLE OUTPUT</span>
          <button 
            onClick={() => setResult('대기 중...')}
            className="text-[10px] text-slate-500 hover:text-slate-300 font-sans border border-slate-700 px-1.5 py-0.5 rounded"
          >
            Clear
          </button>
        </p>
        <pre>{result}</pre>
      </div>
    </div>
  );
}
