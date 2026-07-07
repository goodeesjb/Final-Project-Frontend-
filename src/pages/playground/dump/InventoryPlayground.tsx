import React, { useState } from 'react';
import {
  fetchInventoryList,
  fetchInventoriesByOption,
  createInventory,
  updateInventoryBatch,
  fetchInOutHistory,
  fetchDisposalHistory,
  fetchHistoryByInventory,
  transferInventory
} from '../../features/inventory/api/inventory';

export default function InventoryPlayground() {
  const [result, setResult] = useState<string>('대기 중...');
  
  // 조회 및 단일 조회용 State
  const [optionId, setOptionId] = useState<string>('');
  const [inventoryId, setInventoryId] = useState<string>('');

  // 등록용 State
  const [regProductOptionId, setRegProductOptionId] = useState<string>('');
  const [regQty, setRegQty] = useState<string>('');
  const [regSafetyQty, setRegSafetyQty] = useState<string>('5');
  const [regExpDate, setRegExpDate] = useState<string>(''); // YYYY-MM-DD 혹은 빈값(null)

  // 수정용 State
  const [editInvId, setEditInvId] = useState<string>('');
  const [editQty, setEditQty] = useState<string>('');
  const [editSafetyQty, setEditSafetyQty] = useState<string>('5');
  const [editExpDate, setEditExpDate] = useState<string>('');
  const [changeType, setChangeType] = useState<'IN' | 'OUT' | 'DIS' | 'ADJ'>('ADJ');
  const [note, setNote] = useState<string>('');

  // 이체용 State
  const [fromInvId, setFromInvId] = useState<string>('');
  const [toOptId, setToOptId] = useState<string>('');
  const [transQty, setTransQty] = useState<string>('');
  const [transNote, setTransNote] = useState<string>('');

  const formatOutput = (data: any) => {
    setResult(JSON.stringify(data, null, 2));
  };

  const handleError = (err: any) => {
    setResult(`Error: ${err.message || err}`);
  };

  // 1. 전체 재고 조회
  const handleFetchAll = async () => {
    setResult('전체 재고 조회 중...');
    try {
      const data = await fetchInventoryList();
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  // 2. 옵션별 재고 조회
  const handleFetchByOption = async () => {
    const idNum = Number(optionId);
    if (isNaN(idNum) || idNum <= 0) return alert('올바른 옵션 ID를 입력하세요.');
    setResult(`옵션 ID ${idNum} 재고 배치 목록 조회 중...`);
    try {
      const data = await fetchInventoriesByOption(idNum);
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  // 3. 재고 배치 신규 등록 (옵션 ID 기반)
  const handleCreate = async () => {
    const optIdNum = Number(regProductOptionId);
    const qtyNum = Number(regQty);
    const safetyQtyNum = Number(regSafetyQty);
    if (isNaN(optIdNum) || optIdNum <= 0) return alert('올바른 상품 옵션 ID를 입력하세요.');
    if (isNaN(qtyNum) || qtyNum < 0) return alert('올바른 수량을 입력하세요.');
    if (isNaN(safetyQtyNum) || safetyQtyNum < 0) return alert('올바른 안전 재고 수량을 입력하세요.');

    setResult('재고 등록 중...');
    const dto = {
      productOptionId: optIdNum,
      stockQuantity: qtyNum,
      safetyQuantity: safetyQtyNum,
      expirationDate: regExpDate.trim() || null
    };

    try {
      const data = await createInventory(dto);
      formatOutput(data);
      setRegProductOptionId('');
      setRegQty('');
      setRegExpDate('');
    } catch (err) {
      handleError(err);
    }
  };

  // 4. 특정 배치 재고 수정 (조정)
  const handleUpdate = async () => {
    const invIdNum = Number(editInvId);
    const qtyNum = Number(editQty);
    const safetyQtyNum = Number(editSafetyQty);
    if (isNaN(invIdNum) || invIdNum <= 0) return alert('올바른 재고 ID를 입력하세요.');
    if (isNaN(qtyNum) || qtyNum < 0) return alert('올바른 조정 수량을 입력하세요.');
    if (isNaN(safetyQtyNum) || safetyQtyNum < 0) return alert('올바른 안전 재고 수량을 입력하세요.');

    setResult(`재고 배치 ID ${invIdNum} 수정 중...`);
    const dto = {
      stockQuantity: qtyNum,
      safetyQuantity: safetyQtyNum,
      expirationDate: editExpDate.trim() || null,
      changeType,
      note: note.trim() || '테스트 조정'
    };

    try {
      const data = await updateInventoryBatch(invIdNum, dto);
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  // 5. 입출고 및 폐기 이력 조회
  const handleFetchHistory = async (type: 'inout' | 'disposal') => {
    setResult(`${type === 'inout' ? '입출고' : '폐기'} 이력 조회 중...`);
    try {
      const data = type === 'inout' ? await fetchInOutHistory() : await fetchDisposalHistory();
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  // 6. 특정 재고 배치별 이력 조회
  const handleFetchBatchHistory = async () => {
    const idNum = Number(inventoryId);
    if (isNaN(idNum) || idNum <= 0) return alert('조회할 재고 ID를 입력하세요.');
    setResult(`재고 배치 ID ${idNum} 이력 조회 중...`);
    try {
      const data = await fetchHistoryByInventory(idNum);
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  // 7. 재고 이체
  const handleTransfer = async () => {
    const fromIdNum = Number(fromInvId);
    const toIdNum = Number(toOptId);
    const qtyNum = Number(transQty);
    if (isNaN(fromIdNum) || fromIdNum <= 0) return alert('보내는 재고 배치 ID를 입력하세요.');
    if (isNaN(toIdNum) || toIdNum <= 0) return alert('받는 상품 옵션 ID를 입력하세요.');
    if (isNaN(qtyNum) || qtyNum <= 0) return alert('이체할 수량을 입력하세요.');

    setResult('재고 이체 실행 중...');
    const dto = {
      sourceInventoryId: fromIdNum,
      targetProductOptionId: toIdNum,
      transferQuantity: qtyNum,
      note: transNote.trim() || '테스트 이체'
    };

    try {
      await transferInventory(dto);
      formatOutput({ success: true, message: `이체 성공`, dto });
      setFromInvId('');
      setToOptId('');
      setTransQty('');
      setTransNote('');
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-800">📦 Inventory (재고 관리) Playground</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* 조회 / 이력 섹션 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
          <h3 className="font-semibold text-sm text-slate-600 border-b border-slate-100 pb-1.5 font-sans">🔍 재고 및 이력 조회</h3>
          
          <div className="flex gap-2">
            <button
              onClick={handleFetchAll}
              className="flex-1 py-2 bg-sky-600 text-white rounded-lg text-xs hover:bg-sky-700 transition-colors font-semibold shadow-sm"
            >
              전체 재고 조회
            </button>
            <button
              onClick={() => handleFetchHistory('inout')}
              className="flex-1 py-2 bg-slate-700 text-white rounded-lg text-xs hover:bg-slate-800 transition-colors font-semibold shadow-sm"
            >
              입출고 이력
            </button>
            <button
              onClick={() => handleFetchHistory('disposal')}
              className="flex-1 py-2 bg-rose-600 text-white rounded-lg text-xs hover:bg-rose-700 transition-colors font-semibold shadow-sm"
            >
              폐기 이력
            </button>
          </div>

          <div className="flex flex-col gap-1 pt-2 border-t border-slate-100">
            <label className="text-xs text-slate-400 font-semibold">상품 옵션별 재고 배치 조회</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={optionId}
                onChange={(e) => setOptionId(e.target.value)}
                placeholder="Option ID 입력"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <button
                onClick={handleFetchByOption}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs hover:bg-emerald-700 transition-colors font-semibold shadow-sm"
              >
                옵션별 조회
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1 pt-2 border-t border-slate-100">
            <label className="text-xs text-slate-400 font-semibold">재고 배치별 변동 이력 조회</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={inventoryId}
                onChange={(e) => setInventoryId(e.target.value)}
                placeholder="Inventory ID 입력"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <button
                onClick={handleFetchBatchHistory}
                className="px-4 py-2 bg-slate-700 text-white rounded-lg text-xs hover:bg-slate-800 transition-colors font-semibold shadow-sm"
              >
                배치 이력 조회
              </button>
            </div>
          </div>
        </div>

        {/* 재고 등록 및 수정 섹션 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
          <h3 className="font-semibold text-sm text-slate-600 border-b border-slate-100 pb-1.5 font-sans">📥 재고 입고 & 조정</h3>
          
          <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 space-y-2">
            <p className="text-xs font-bold text-slate-500">➕ 새 재고 배치 등록 (입고)</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={regProductOptionId}
                onChange={(e) => setRegProductOptionId(e.target.value)}
                placeholder="Option ID (상품 옵션 ID)"
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="number"
                value={regQty}
                onChange={(e) => setRegQty(e.target.value)}
                placeholder="수량"
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="number"
                value={regSafetyQty}
                onChange={(e) => setRegSafetyQty(e.target.value)}
                placeholder="안전재고"
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="date"
                value={regExpDate}
                onChange={(e) => setRegExpDate(e.target.value)}
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
            <button
              onClick={handleCreate}
              className="w-full py-1.5 bg-indigo-600 text-white rounded-lg text-xs hover:bg-indigo-700 transition-colors font-semibold shadow-sm"
            >
              재고 등록
            </button>
          </div>

          <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 space-y-2">
            <p className="text-xs font-bold text-slate-500">✏️ 특정 재고 배치 수정 / 조정</p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                value={editInvId}
                onChange={(e) => setEditInvId(e.target.value)}
                placeholder="Inventory ID"
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="number"
                value={editQty}
                onChange={(e) => setEditQty(e.target.value)}
                placeholder="조정할 수량"
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="number"
                value={editSafetyQty}
                onChange={(e) => setEditSafetyQty(e.target.value)}
                placeholder="안전재고"
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="date"
                value={editExpDate}
                onChange={(e) => setEditExpDate(e.target.value)}
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <select
                value={changeType}
                onChange={(e) => setChangeType(e.target.value as any)}
                className="w-full border border-slate-200 p-1.5 rounded text-xs bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="IN">IN (입고)</option>
                <option value="OUT">OUT (출고)</option>
                <option value="DIS">DIS (폐기)</option>
                <option value="ADJ">ADJ (기타조정)</option>
              </select>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="변동 사유 입력"
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
            <button
              onClick={handleUpdate}
              className="w-full py-1.5 bg-amber-500 text-white rounded-lg text-xs hover:bg-amber-600 transition-colors font-semibold shadow-sm"
            >
              재고 변경 실행
            </button>
          </div>
        </div>
      </div>

      {/* 재고 이체 섹션 */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
        <h3 className="font-semibold text-sm text-slate-600 border-b border-slate-100 pb-1.5">🔄 재고 이체 (Transfer)</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-slate-400 font-semibold">보내는 재고 ID</label>
            <input
              type="number"
              value={fromInvId}
              onChange={(e) => setFromInvId(e.target.value)}
              placeholder="Source Inv ID"
              className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-slate-400 font-semibold">받는 상품 옵션 ID</label>
            <input
              type="number"
              value={toOptId}
              onChange={(e) => setToOptId(e.target.value)}
              placeholder="Target Option ID"
              className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-slate-400 font-semibold">이체 수량</label>
            <input
              type="number"
              value={transQty}
              onChange={(e) => setTransQty(e.target.value)}
              placeholder="Quantity"
              className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-slate-400 font-semibold">이체 비고</label>
            <input
              type="text"
              value={transNote}
              onChange={(e) => setTransNote(e.target.value)}
              placeholder="Note"
              className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>
        </div>
        <button
          onClick={handleTransfer}
          className="w-full py-2 bg-indigo-600 text-white rounded-lg text-xs hover:bg-indigo-700 transition-colors font-semibold shadow-sm"
        >
          재고 이체 실행
        </button>
      </div>

      <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-auto max-h-[300px] shadow-inner">
        <p className="text-slate-400 font-bold border-b border-slate-700 pb-1.5 mb-1.5 flex justify-between items-center">
          <span>CONSOLE OUTPUT</span>
          <button 
            onClick={() => setResult('대기 중...')}
            className="text-[10px] text-slate-505 hover:text-slate-300 font-sans border border-slate-700 px-1.5 py-0.5 rounded"
          >
            Clear
          </button>
        </p>
        <pre>{result}</pre>
      </div>
    </div>
  );
}
