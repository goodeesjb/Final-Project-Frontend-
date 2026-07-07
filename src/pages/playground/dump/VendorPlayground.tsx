import React, { useState } from 'react';
import { fetchVendorList, createVendor, updateVendor, deleteVendor } from '../../features/vendor/api/vendor';

export default function VendorPlayground() {
  const [result, setResult] = useState<string>('대기 중...');
  const [vendorName, setVendorName] = useState<string>('');
  const [vendorTel, setVendorTel] = useState<string>('');
  const [vendorCode, setVendorCode] = useState<string>('');
  
  const [editId, setEditId] = useState<string>('');
  const [editName, setEditName] = useState<string>('');
  const [editTel, setEditTel] = useState<string>('');
  
  const [deleteId, setDeleteId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  const formatOutput = (data: any) => {
    setResult(JSON.stringify(data, null, 2));
  };

  const handleError = (err: any) => {
    setResult(`Error: ${err.message || err}`);
  };

  const handleFetchAll = async () => {
    setResult('조회 중...');
    try {
      const status = statusFilter !== '' ? Number(statusFilter) : undefined;
      const data = await fetchVendorList(status);
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  const handleCreate = async () => {
    if (!vendorName.trim()) {
      alert('업체 이름을 입력하세요.');
      return;
    }
    if (!vendorTel.trim()) {
      alert('업체 연락처를 입력하세요.');
      return;
    }
    if (!vendorCode.trim()) {
      alert('업체 코드를 입력하세요.');
      return;
    }

    setResult('등록 중...');
    try {
      const msg = await createVendor({ vendorName, vendorTel, vendorCode });
      formatOutput({ message: msg, vendorName, vendorTel,vendorCode });
      setVendorName('');
      setVendorTel('');
      setVendorCode('');
    } catch (err) {
      handleError(err);
    }
  };

  const handleUpdate = async () => {
    const idNum = Number(editId);
    if (isNaN(idNum) || idNum <= 0) {
      alert('올바른 업체 ID를 입력하세요.');
      return;
    }
    if (!editName.trim()) {
      alert('수정할 업체 이름을 입력하세요.');
      return;
    }
    if (!editTel.trim()) {
      alert('수정할 업체 연락처를 입력하세요.');
      return;
    }
    setResult('수정 중...');
    try {
      const msg = await updateVendor(idNum, { vendorName: editName, vendorTel: editTel });
      formatOutput({ message: msg, vendorId: idNum, vendorName: editName, vendorTel: editTel });
      setEditId('');
      setEditName('');
      setEditTel('');
    } catch (err) {
      handleError(err);
    }
  };

  const handleDelete = async () => {
    const idNum = Number(deleteId);
    if (isNaN(idNum) || idNum <= 0) {
      alert('올바른 업체 ID를 입력하세요.');
      return;
    }
    if (!confirm(`정말로 업체 ID ${idNum}번을 삭제(비활성화)하시겠습니까?`)) {
      return;
    }
    setResult('삭제 중...');
    try {
      const msg = await deleteVendor(idNum);
      formatOutput({ message: msg, vendorId: idNum });
      setDeleteId('');
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-800">🏢 Vendor (업체) Playground</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 조회 및 삭제 섹션 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
          <h3 className="font-semibold text-sm text-slate-600">조회 및 삭제</h3>
          
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-slate-400 font-semibold">업체 조회 필터 (상태)</label>
            <div className="flex gap-2">
              <select 
                value={statusFilter} 
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full border border-slate-200 p-2 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="">전체 (상태 무관)</option>
                <option value="1">활동 중 (1)</option>
                <option value="-1">비활동/삭제 (-1)</option>
              </select>
              <button
                onClick={handleFetchAll}
                className="px-4 py-2 bg-sky-600 text-white rounded-lg text-sm hover:bg-sky-700 transition-colors font-semibold shadow-sm"
              >
                조회
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1 pt-2 border-t border-slate-100">
            <label className="text-xs text-slate-400 font-semibold">업체 삭제 (비활성화)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={deleteId}
                onChange={(e) => setDeleteId(e.target.value)}
                placeholder="삭제할 업체 ID"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-rose-600 text-white rounded-lg text-sm hover:bg-rose-700 transition-colors font-semibold shadow-sm"
              >
                삭제
              </button>
            </div>
          </div>
        </div>

        {/* 등록 및 수정 섹션 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
          <h3 className="font-semibold text-sm text-slate-600">등록 및 수정</h3>
          
          <div className="flex flex-col gap-2">
            <label className="text-xs text-slate-400 font-semibold">신규 업체 등록</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="업체명"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="text"
                value={vendorTel}
                onChange={(e) => setVendorTel(e.target.value)}
                placeholder="연락처 (예: 02-1234-5678)"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="text"
                value={vendorCode}
                maxLength={2} 
                onChange={(e) => {
                  const rawValue = e.target.value;
                  const filteredValue = rawValue.replace(/[^a-zA-Z]/g, "");
                  setVendorCode(filteredValue.toUpperCase());
                }}
                placeholder="업체 코드 (예: AA)"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
            <button
              onClick={handleCreate}
              className="w-full py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 transition-colors font-semibold shadow-sm"
            >
              업체 등록
            </button>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
            <label className="text-xs text-slate-400 font-semibold">업체 정보 수정</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={editId}
                onChange={(e) => setEditId(e.target.value)}
                placeholder="ID"
                className="w-16 border border-slate-200 p-2 rounded-lg text-sm text-center focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="새 업체명"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="text"
                value={editTel}
                onChange={(e) => setEditTel(e.target.value)}
                placeholder="새 연락처"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <button
                onClick={handleUpdate}
                className="px-4 py-2 bg-amber-500 text-white rounded-lg text-sm hover:bg-amber-600 transition-colors font-semibold shadow-sm"
              >
                수정
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-auto max-h-[300px] shadow-inner">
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
