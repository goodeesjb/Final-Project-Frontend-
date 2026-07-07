import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  ChevronDown, 
  ChevronUp, 
  Plus, 
  RefreshCw, 
  Terminal, 
  Info,
  CheckCircle2,
  AlertCircle,
  Save
} from 'lucide-react';
import { fetchCategoryList } from '../api/category';
import type { Category } from '../../../types';
import { useCategoryDragDrop } from '../hooks/useCategoryDragDrop';
import { useCategoryForm } from '../hooks/useCategoryForm';
import { CategoryTreeView } from './CategoryTreeView';
import { CategoryFormModal } from './CategoryFormModal';
import { Tooltip } from '../../../components/ui/tooltip';

export function CategoryConsole() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false); // 💡 변경 가이드 접기 기본값
  const [allExpanded, setAllExpanded] = useState<boolean>(false); // 💡 일괄 펼치기/접기 토글용 (접힘이 기본)
  
  // API 및 내부 액션 통신 로그 상태
  const [logs, setLogs] = useState<{ id: string; time: string; type: 'info' | 'success' | 'error'; message: string }[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('대기 중...');
  const [statusType, setStatusType] = useState<'info' | 'success' | 'error' | 'loading'>('info');

  const handleToggleExpandAll = () => {
    if (allExpanded) {
      dragDrop.handleCollapseAll();
      setAllExpanded(false);
    } else {
      dragDrop.handleExpandAll();
      setAllExpanded(true);
    }
  };

  const addLog = (type: 'info' | 'success' | 'error', message: string) => {
    const time = new Date().toLocaleTimeString('ko-KR', { hour12: false });
    setLogs(prev => [
      { id: Math.random().toString(), time, type, message },
      ...prev.slice(0, 49)
    ]);
    setStatusMessage(message);
    setStatusType(type === 'info' ? 'info' : type === 'success' ? 'success' : 'error');
  };

  const sortActiveFirst = (list: Category[]): Category[] => {
    return [...list].sort((a, b) => {
      const aActive = a.status !== 'DELETED';
      const bActive = b.status !== 'DELETED';
      if (aActive && !bActive) return -1;
      if (!aActive && bActive) return 1;
      return (a.sortOrder || 0) - (b.sortOrder || 0);
    }).map(item => {
      if (item.subCategory && item.subCategory.length > 0) {
        return {
          ...item,
          subCategory: sortActiveFirst(item.subCategory)
        };
      }
      return item;
    });
  };

  const loadCategories = async () => {
    setIsLoading(true);
    setStatusType('loading');
    addLog('info', '서버로부터 최신 카테고리 데이터 조회 시작...');
    try {
      const data = await fetchCategoryList();
      const sortedData = sortActiveFirst(data);
      setCategories(sortedData);
      
      const initialExpanded: Record<number, boolean> = {};
      sortedData.forEach(c => {
        initialExpanded[c.categoryCode] = false; // 기본값을 접힌 상태로 설정
      });
      dragDrop.setExpandedParents(prev => ({ ...initialExpanded, ...prev }));
      addLog('success', '카테고리 데이터 로드 및 정렬 매핑 완료.');
    } catch (err: any) {
      addLog('error', `데이터 로드 에러: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const form = useCategoryForm(loadCategories, addLog);
  const dragDrop = useCategoryDragDrop(categories, setCategories, addLog, sortActiveFirst);

  useEffect(() => {
    loadCategories();
  }, []);

  const getStatusVisualStyles = () => {
    switch (statusType) {
      case 'success':
        return {
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
          icon: <CheckCircle2 className="text-emerald-500" size={16} />
        };
      case 'error':
        return {
          bg: 'bg-rose-50 border-rose-200 text-rose-800',
          icon: <AlertCircle className="text-rose-500" size={16} />
        };
      case 'loading':
        return {
          bg: 'bg-indigo-50 border-indigo-200 text-indigo-800',
          icon: <RefreshCw className="animate-spin text-indigo-500" size={16} />
        };
      default:
        return {
          bg: 'bg-slate-50 border-slate-200 text-slate-800',
          icon: <Info className="text-slate-500" size={16} />
        };
    }
  };

  const statusStyle = getStatusVisualStyles();

  return (
    <div className="w-full text-slate-800 font-sans">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800">카테고리 관리</h2>
      </div>
      
      {/* 1. 통합 액션 & 처리결과 바 (헤더 및 상세 콘솔 제거) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4 border-b border-slate-200 pb-3 select-none">
        {/* 좌측: 콤팩트한 처리 결과 상태 뱃지 */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-xs ${statusStyle.bg}`}>
          {statusStyle.icon}
          <span className="truncate max-w-[280px] sm:max-w-[400px]">
            {statusMessage.split('\n')[0]}
          </span>
        </div>

        {/* 우측: 유틸리티 버튼 모음 */}
        <div className="flex items-center gap-2 ml-auto sm:ml-0">
          {dragDrop.isDirty && (
            <span className="px-2.5 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-full animate-pulse mr-1">
              ⚠️ 변경사항 저장 필요
            </span>
          )}
          {dragDrop.isDirty && (
            <Tooltip content="순서 저장 적용">
              <button
                onClick={dragDrop.handleSaveAll}
                disabled={isLoading || dragDrop.isSaving}
                className="flex items-center justify-center w-9 h-9 bg-indigo-600 hover:bg-indigo-700 border border-indigo-600 text-white rounded-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
              >
                <Save size={16} />
              </button>
            </Tooltip>
          )}
          <Tooltip content="카테고리 추가">
            <button
              onClick={() => form.setShowCreateModal(true)}
              className="flex items-center justify-center w-9 h-9 bg-indigo-600 hover:bg-indigo-700 border border-indigo-600 text-white rounded-lg active:scale-95 transition-all shadow-sm cursor-pointer"
            >
              <Plus size={16} />
            </button>
          </Tooltip>
          <Tooltip content={allExpanded ? "전체 접기" : "전체 펼치기"}>
            <button
              onClick={handleToggleExpandAll}
              className="flex items-center justify-center w-9 h-9 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-sm cursor-pointer"
            >
              {allExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </Tooltip>
          <Tooltip content={showGuide ? "가이드 접기" : "정렬 변경 가이드"}>
            <button
              onClick={() => setShowGuide(!showGuide)}
              className={`flex items-center justify-center w-9 h-9 border rounded-lg active:scale-95 transition-all shadow-sm cursor-pointer ${
                showGuide
                  ? 'bg-indigo-50 border-indigo-300 text-indigo-600 hover:bg-indigo-100'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Info size={16} />
            </button>
          </Tooltip>
          <Tooltip content="새로고침">
            <button
              onClick={loadCategories}
              disabled={isLoading || dragDrop.isSaving}
              className="flex items-center justify-center w-9 h-9 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 active:scale-95 disabled:opacity-50 transition-all shadow-sm cursor-pointer"
            >
              <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            </button>
          </Tooltip>
        </div>
      </div>

      {/* 1-1. 가이드 토글 확장 영역 */}
      {showGuide && (
        <div className="mb-4 p-4 bg-white border border-slate-200 rounded-xl shadow-xs animate-fade-in text-xs text-slate-600">
          <h3 className="text-xs font-semibold text-slate-800 mb-2 flex items-center gap-1.5">
            <Info size={14} className="text-indigo-500" />
            정렬 변경 가이드라인
          </h3>
          <ul className="space-y-1.5 leading-relaxed">
            <li className="flex items-start gap-1.5">
              <span className="text-indigo-500 font-bold">•</span>
              <span>각 카테고리 좌측의 <strong>그립 아이콘(⋮⋮)</strong> 영역을 드래그하여 순서를 변경할 수 있습니다.</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span className="text-indigo-500 font-bold">•</span>
              <span><strong>대분류</strong>는 대분류끼리만, <strong>중분류</strong>는 동일한 대분류 내 중분류끼리만 순서 교환이 가능합니다.</span>
            </li>
          </ul>
        </div>
      )}

      {/* 3. 카테고리 트리 */}
      <CategoryTreeView
        categories={categories}
        expandedParents={dragDrop.expandedParents}
        dragOverItemCode={dragDrop.dragOverItemCode}
        toggleParent={dragDrop.toggleParent}
        handleDragStart={dragDrop.handleDragStart}
        handleDragEnd={dragDrop.handleDragEnd}
        handleDragOver={dragDrop.handleDragOver}
        handleDragLeave={dragDrop.handleDragLeave}
        handleDrop={dragDrop.handleDrop}
        getTranslationStyle={dragDrop.getTranslationStyle}
        handleEditOpen={form.handleEditOpen}
        handleDelete={form.handleDelete}
        handleRestore={form.handleRestore}
        isLoading={isLoading}
      />

      {/* 4. 카테고리 CUD 다이얼로그 모달 */}
      <CategoryFormModal
        categories={categories}
        showCreateModal={form.showCreateModal}
        setShowCreateModal={form.setShowCreateModal}
        newCategoryName={form.newCategoryName}
        setNewCategoryName={form.setNewCategoryName}
        newCategoryParentCode={form.newCategoryParentCode}
        setNewCategoryParentCode={form.setNewCategoryParentCode}
        handleCreate={form.handleCreate}
        showEditModal={form.showEditModal}
        setShowEditModal={form.setShowEditModal}
        editingCategoryCode={form.editingCategoryCode}
        editingCategoryName={form.editingCategoryName}
        setEditingCategoryName={form.setEditingCategoryName}
        editingCategoryParentCode={form.editingCategoryParentCode}
        setEditingCategoryParentCode={form.setEditingCategoryParentCode}
        handleUpdate={form.handleUpdate}
      />

    </div>
  );
}
