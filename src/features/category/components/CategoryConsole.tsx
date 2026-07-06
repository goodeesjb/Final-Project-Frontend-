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
  
  // API 및 내부 액션 통신 로그 상태
  const [logs, setLogs] = useState<{ id: string; time: string; type: 'info' | 'success' | 'error'; message: string }[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>('대기 중...');
  const [statusType, setStatusType] = useState<'info' | 'success' | 'error' | 'loading'>('info');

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
        initialExpanded[c.categoryCode] = true;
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
          icon: <CheckCircle2 className="text-emerald-500" size={20} />
        };
      case 'error':
        return {
          bg: 'bg-rose-50 border-rose-200 text-rose-800',
          icon: <AlertCircle className="text-rose-500" size={20} />
        };
      case 'loading':
        return {
          bg: 'bg-indigo-50 border-indigo-200 text-indigo-800',
          icon: <RefreshCw className="animate-spin text-indigo-500" size={20} />
        };
      default:
        return {
          bg: 'bg-slate-50 border-slate-200 text-slate-800',
          icon: <Info className="text-slate-500" size={20} />
        };
    }
  };

  const statusStyle = getStatusVisualStyles();

  return (
    <div className="p-6 max-w-5xl mx-auto bg-slate-50/50 rounded-2xl border border-slate-100 shadow-sm text-slate-800 font-sans">
      
      {/* 1. 상단 헤더 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">쇼핑몰 카테고리 정렬 관리</h2>
            {dragDrop.isDirty && (
              <span className="px-2 py-0.5 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-full animate-pulse">
                ⚠️ 변경사항 저장 필요
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            HTML5 Drag & Drop API를 활용한 대분류/중분류 노출 순서 관리 화면 (동일 계층 내 정렬 가능)
          </p>
        </div>
        <div className="flex items-center gap-2">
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
          <Tooltip content="전체 펼치기">
            <button
              onClick={dragDrop.handleExpandAll}
              className="flex items-center justify-center w-9 h-9 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-sm cursor-pointer"
            >
              <ChevronDown size={16} />
            </button>
          </Tooltip>
          <Tooltip content="전체 접기">
            <button
              onClick={dragDrop.handleCollapseAll}
              className="flex items-center justify-center w-9 h-9 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-sm cursor-pointer"
            >
              <ChevronUp size={16} />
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

      {/* 2. 안내 및 결과 패널 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* 가이드 */}
        <div className="lg:col-span-7 bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
              <Info size={16} className="text-indigo-500" />
              정렬 변경 가이드
            </h3>
            <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-indigo-500 font-bold">•</span>
                <span>각 카테고리 좌측의 <strong>그립 아이콘(⋮⋮)</strong> 영역을 드래그하여 순서를 변경할 수 있습니다.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-indigo-500 font-bold">•</span>
                <span><strong>대분류</strong>는 대분류끼리만, <strong>중분류</strong>는 동일한 대분류 내 중분류끼리만 순서 교환이 가능합니다.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-indigo-500 font-bold">•</span>
                <span>순서 조정을 마치면 즉시 변경 사항이 DB에 저장되고 최신 정렬로 자동 조회됩니다.</span>
              </li>
            </ul>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 bg-indigo-500 rounded-full animate-pulse"></span>
            <span className="text-xs text-slate-500 font-medium">실시간 API 통신 활성화 상태</span>
          </div>
        </div>

        {/* 상태/결과 콘솔 */}
        <div className="lg:col-span-5 flex flex-col h-full">
          <div className={`flex items-start gap-3 p-4 rounded-xl border ${statusStyle.bg} shadow-xs mb-3 flex-1`}>
            <div className="mt-0.5">{statusStyle.icon}</div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold mb-1">처리 결과</h4>
              <p className="text-xs font-medium opacity-90 break-words whitespace-pre-line">
                {statusMessage.split('\n')[0]}
              </p>
            </div>
          </div>
          
          {/* 터미널 상세 콘솔 */}
          <div className="bg-slate-950 text-slate-300 p-3 rounded-xl border border-slate-800 font-mono text-[11px] h-28 overflow-y-auto flex flex-col shadow-inner">
            <div className="flex items-center gap-1.5 text-slate-500 border-b border-slate-800 pb-1.5 mb-1.5">
              <Terminal size={12} />
              <span>Console Log</span>
            </div>
            <pre className="flex-1 whitespace-pre-wrap text-left text-slate-300">{statusMessage}</pre>
          </div>
        </div>
      </div>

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
