import React from 'react';
import { 
  Folder, 
  FolderOpen, 
  ChevronRight, 
  ChevronDown, 
  GripVertical, 
  Pencil, 
  Trash2, 
  RotateCcw,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import type { Category } from '../../../types';
import { Tooltip } from '../../../components/ui/tooltip';

interface CategoryTreeViewProps {
  categories: Category[];
  expandedParents: Record<number, boolean>;
  dragOverItemCode: number | null;
  toggleParent: (code: number) => void;
  
  // Drag & Drop
  handleDragStart: (e: React.DragEvent, item: Category, parentCode: number | null) => void;
  handleDragEnd: () => void;
  handleDragOver: (e: React.DragEvent, targetParentCode: number | null, targetCode: number) => void;
  handleDragLeave: () => void;
  handleDrop: (e: React.DragEvent) => void;
  getTranslationStyle: (categoryCode: number, parentCode: number | null) => React.CSSProperties;
  
  // CRUD
  handleEditOpen: (category: Category) => void;
  handleDelete: (categoryCode: number, categoryName: string) => Promise<void>;
  handleRestore: (categoryCode: number, categoryName: string) => Promise<void>;
  
  isLoading: boolean;
}

export function CategoryTreeView({
  categories,
  expandedParents,
  dragOverItemCode,
  toggleParent,
  handleDragStart,
  handleDragEnd,
  handleDragOver,
  handleDragLeave,
  handleDrop,
  getTranslationStyle,
  handleEditOpen,
  handleDelete,
  handleRestore,
  isLoading
}: CategoryTreeViewProps) {
  if (isLoading && categories.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white border border-slate-200 rounded-xl shadow-xs">
        <RefreshCw className="animate-spin text-indigo-500 mb-3" size={32} />
        <p className="text-slate-500 text-sm font-medium">카테고리를 불러오는 중입니다...</p>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="text-center py-20 bg-white border border-slate-200 rounded-xl shadow-xs">
        <AlertCircle className="text-slate-400 mx-auto mb-3" size={36} />
        <p className="text-slate-500 text-sm font-medium">조회된 카테고리가 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4" onDragOver={(e) => e.preventDefault()}>
      {categories.map((parent) => {
        const isExpanded = expandedParents[parent.categoryCode];
        const isInactive = parent.status === 'DELETED';
        const isDragOver = dragOverItemCode === parent.categoryCode;
        
        return (
          <div 
            key={parent.categoryCode} 
            data-parent-code="null"
            data-category-code={parent.categoryCode}
            draggable={false}
            onDragStart={(e) => handleDragStart(e, parent, null)}
            onDragEnd={handleDragEnd}
            onDragOver={(e) => handleDragOver(e, null, parent.categoryCode)}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className="py-2"
          >
            {/* 실질적 비주얼 카드 (번역 및 디자인 적용) */}
            <div
              className={`rounded-xl border shadow-xs transition-all duration-200 ${
                isInactive 
                  ? 'opacity-65 grayscale bg-slate-100 border-slate-200/80 shadow-none' 
                  : 'bg-white border-slate-200 hover:border-slate-300'
              } ${
                isDragOver 
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/10' 
                  : ''
              }`}
              style={getTranslationStyle(parent.categoryCode, null)}
            >
              {/* 대분류 헤더 */}
              <div className="flex items-center justify-between p-4 border-b border-slate-100 hover:bg-slate-50/30 transition-colors">
                <div className="flex items-center gap-3">
                  <button 
                    type="button"
                    className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                    onClick={() => toggleParent(parent.categoryCode)}
                  >
                    {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                  </button>
                   
                  {!isInactive ? (
                    <div 
                      className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-indigo-500 p-1 transition-colors" 
                      title="드래그하여 순서 변경"
                      data-grip-handle="true"
                      onMouseDown={(e) => {
                        const wrapper = (e.currentTarget as HTMLElement).closest('[data-category-code]');
                        if (wrapper) wrapper.setAttribute('draggable', 'true');
                      }}
                      onMouseUp={(e) => {
                        const wrapper = (e.currentTarget as HTMLElement).closest('[data-category-code]');
                        if (wrapper && !isDraggingRef.current) wrapper.setAttribute('draggable', 'false');
                      }}
                    >
                      <GripVertical size={16} />
                    </div>
                  ) : (
                    <div className="w-6" />
                  )}
                   
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                      <Folder size={16} />
                    </span>
                    <span className={`text-sm font-semibold ${isInactive ? 'line-through text-slate-400' : 'text-slate-700'}`}>{parent.categoryName}</span>
                    <span className="text-xs text-slate-400 font-mono">({parent.categoryCode})</span>
                    {isInactive && (
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-600 border border-rose-100 rounded-md">
                        비활성
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-1">
                  <Tooltip content="카테고리 수정">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditOpen(parent);
                      }}
                      className="p-1 rounded-lg border transition-all flex items-center justify-center w-5 h-5 border-slate-200 bg-white hover:bg-amber-50 text-slate-500 hover:text-amber-600 shadow-sm"
                    >
                      <Pencil size={11} />
                    </button>
                  </Tooltip>
                  {isInactive ? (
                    <Tooltip content="카테고리 복구">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRestore(parent.categoryCode, parent.categoryName);
                        }}
                        className="p-1 rounded-lg border transition-all flex items-center justify-center w-5 h-5 border-slate-200 bg-white hover:bg-emerald-50 text-slate-500 hover:text-emerald-600 shadow-sm"
                      >
                        <RotateCcw size={11} />
                      </button>
                    </Tooltip>
                  ) : (
                    <Tooltip content="카테고리 삭제">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(parent.categoryCode, parent.categoryName);
                        }}
                        className="p-1 rounded-lg border transition-all flex items-center justify-center w-5 h-5 border-slate-200 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 shadow-sm"
                      >
                        <Trash2 size={11} />
                      </button>
                    </Tooltip>
                  )}
                  {parent.subCategory && parent.subCategory.length > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                      하위 {parent.subCategory.length}개
                    </span>
                  )}
                </div>
              </div>
              
              {/* 중분류 리스트 */}
              {isExpanded && (
                <div className="p-4 bg-slate-50/30 rounded-b-xl border-t border-slate-50">
                  {parent.subCategory && parent.subCategory.length > 0 ? (
                    <div className="space-y-2 pl-4 border-l border-slate-200" onDragOver={(e) => e.preventDefault()}>
                      {parent.subCategory.map((child) => {
                        const isChildDragOver = dragOverItemCode === child.categoryCode;
                        const isChildInactive = child.status === 'DELETED';
                        return (
                          <div
                            key={child.categoryCode}
                            data-parent-code={parent.categoryCode}
                            data-category-code={child.categoryCode}
                            draggable={false}
                            onDragStart={(e) => handleDragStart(e, child, parent.categoryCode)}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => handleDragOver(e, parent.categoryCode, child.categoryCode)}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            className="py-1"
                          >
                            {/* 실질적 비주얼 행 */}
                            <div
                              className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-200 ${
                                isChildInactive 
                                  ? 'opacity-65 grayscale bg-slate-100 border-slate-200/80' 
                                  : 'bg-white border-slate-100 hover:border-slate-200 hover:shadow-xs'
                              } ${
                                isChildDragOver 
                                  ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/10' 
                                  : ''
                              }`}
                              style={getTranslationStyle(child.categoryCode, parent.categoryCode)}
                            >
                              <div className="flex items-center gap-3">
                                {!isChildInactive ? (
                                  <div 
                                    className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-indigo-500 p-1 transition-colors" 
                                    title="드래그하여 순서 변경"
                                    data-grip-handle="true"
                                    onMouseDown={(e) => {
                                      const wrapper = (e.currentTarget as HTMLElement).closest('[data-category-code]');
                                      if (wrapper) wrapper.setAttribute('draggable', 'true');
                                    }}
                                    onMouseUp={(e) => {
                                      const wrapper = (e.currentTarget as HTMLElement).closest('[data-category-code]');
                                      if (wrapper) wrapper.setAttribute('draggable', 'false');
                                    }}
                                  >
                                    <GripVertical size={14} />
                                  </div>
                                ) : (
                                  <div className="w-5" />
                                )}
                                
                                <div className="flex items-center gap-2">
                                  <span className="p-1 rounded bg-slate-100 text-slate-500">
                                    <FolderOpen size={14} />
                                  </span>
                                  <span className={`text-sm font-medium ${isChildInactive ? 'line-through text-slate-400' : 'text-slate-600'}`}>{child.categoryName}</span>
                                  <span className="text-xs text-slate-400 font-mono">({child.categoryCode})</span>
                                  {isChildInactive && (
                                    <span className="px-2 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-600 border border-rose-100 rounded-md">
                                      비활성
                                    </span>
                                  )}
                                </div>
                              </div>
                              
                              <div className="flex items-center gap-1">
                                <Tooltip content="카테고리 수정">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleEditOpen(child);
                                    }}
                                    className="p-1 rounded-lg border transition-all flex items-center justify-center w-5 h-5 border-slate-200 bg-white hover:bg-amber-50 text-slate-500 hover:text-amber-600 shadow-sm"
                                  >
                                    <Pencil size={11} />
                                  </button>
                                </Tooltip>
                                {isChildInactive ? (
                                  !isInactive ? (
                                    <Tooltip content="카테고리 복구">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRestore(child.categoryCode, child.categoryName);
                                        }}
                                        className="p-1 rounded-lg border transition-all flex items-center justify-center w-5 h-5 border-slate-200 bg-white hover:bg-emerald-50 text-slate-500 hover:text-emerald-600 shadow-sm"
                                      >
                                        <RotateCcw size={11} />
                                      </button>
                                    </Tooltip>
                                  ) : null
                                ) : (
                                  <Tooltip content="카테고리 삭제">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete(child.categoryCode, child.categoryName);
                                      }}
                                      className="p-1 rounded-lg border transition-all flex items-center justify-center w-5 h-5 border-slate-200 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 shadow-sm"
                                    >
                                      <Trash2 size={11} />
                                    </button>
                                  </Tooltip>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-sm text-slate-400">
                      하위 카테고리가 존재하지 않습니다.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const isDraggingRef = { current: false };
