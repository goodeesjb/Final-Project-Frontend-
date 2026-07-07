import React, { useState } from 'react';
import { fetchTagList, createTag, updateTag, searchTags } from '../../features/product/api/tag';

export default function TagPlayground() {
  const [result, setResult] = useState<string>('대기 중...');
  const [tagName, setTagName] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editId, setEditId] = useState<string>('');
  const [editName, setEditName] = useState<string>('');

  const formatOutput = (data: any) => {
    setResult(JSON.stringify(data, null, 2));
  };

  const handleError = (err: any) => {
    setResult(`Error: ${err.message || err}`);
  };

  const handleFetchAll = async () => {
    setResult('조회 중...');
    try {
      const data = await fetchTagList();
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  const handleCreate = async () => {
    if (!tagName.trim()) {
      alert('태그 이름을 입력하세요.');
      return;
    }
    setResult('등록 중...');
    try {
      const msg = await createTag({ tagName });
      formatOutput({ message: msg, tagName });
      setTagName('');
    } catch (err) {
      handleError(err);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      alert('검색어를 입력하세요.');
      return;
    }
    setResult('검색 중...');
    try {
      const data = await searchTags(searchQuery);
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  const handleUpdate = async () => {
    const idNum = Number(editId);
    if (isNaN(idNum) || idNum <= 0) {
      alert('올바른 태그 ID를 입력하세요.');
      return;
    }
    if (!editName.trim()) {
      alert('수정할 태그 이름을 입력하세요.');
      return;
    }
    setResult('수정 중...');
    try {
      const msg = await updateTag(idNum, { tagName: editName });
      formatOutput({ message: msg, tagId: idNum, tagName: editName });
      setEditId('');
      setEditName('');
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-800">🏷️ Tag (태그) Playground</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 조회 및 검색 섹션 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
          <h3 className="font-semibold text-sm text-slate-600">조회 및 검색</h3>
          
          <div className="flex gap-2">
            <button
              onClick={handleFetchAll}
              className="flex-1 py-2 bg-sky-600 text-white rounded-lg text-sm hover:bg-sky-700 transition-colors font-semibold shadow-sm"
            >
              전체 목록 조회
            </button>
          </div>

          <div className="flex flex-col gap-1 pt-2 border-t border-slate-100">
            <label className="text-xs text-slate-400 font-semibold">태그 검색</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="검색할 태그명 입력"
                className="flex-1 border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <button
                onClick={handleSearch}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700 transition-colors font-semibold shadow-sm"
              >
                검색
              </button>
            </div>
          </div>
        </div>

        {/* 등록 및 수정 섹션 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
          <h3 className="font-semibold text-sm text-slate-600">등록 및 수정</h3>
          
          <div className="flex flex-col gap-1">
            <label className="text-xs text-slate-400 font-semibold">신규 태그 등록</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                placeholder="등록할 태그명"
                className="flex-1 border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <button
                onClick={handleCreate}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 transition-colors font-semibold shadow-sm"
              >
                등록
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1 pt-2 border-t border-slate-100">
            <label className="text-xs text-slate-400 font-semibold">태그 정보 수정</label>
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
                placeholder="새 태그명"
                className="flex-1 border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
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
