import React from 'react';
import { X } from 'lucide-react';
import type { Category } from '../../../types';

interface CategoryFormModalProps {
  categories: Category[];
  
  // 등록 상태 & 함수
  showCreateModal: boolean;
  setShowCreateModal: (show: boolean) => void;
  newCategoryName: string;
  setNewCategoryName: (name: string) => void;
  newCategoryParentCode: string;
  setNewCategoryParentCode: (code: string) => void;
  handleCreate: () => Promise<void>;
  
  // 수정 상태 & 함수
  showEditModal: boolean;
  setShowEditModal: (show: boolean) => void;
  editingCategoryCode: number | null;
  editingCategoryName: string;
  setEditingCategoryName: (name: string) => void;
  editingCategoryParentCode: string;
  setEditingCategoryParentCode: (code: string) => void;
  handleUpdate: () => Promise<void>;
}

export function CategoryFormModal({
  categories,
  showCreateModal,
  setShowCreateModal,
  newCategoryName,
  setNewCategoryName,
  newCategoryParentCode,
  setNewCategoryParentCode,
  handleCreate,
  showEditModal,
  setShowEditModal,
  editingCategoryCode,
  editingCategoryName,
  setEditingCategoryName,
  editingCategoryParentCode,
  setEditingCategoryParentCode,
  handleUpdate
}: CategoryFormModalProps) {
  return (
    <>
      {/* 추가 모달 */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">새 카테고리 추가</h3>
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setNewCategoryName('');
                  setNewCategoryParentCode('');
                }}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  카테고리명
                </label>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="카테고리명을 입력하세요"
                  className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  상위 카테고리
                </label>
                <select
                  value={newCategoryParentCode}
                  onChange={(e) => setNewCategoryParentCode(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                >
                  <option value="">대분류로 등록 (상위 없음)</option>
                  {categories.map((parent) => (
                    <option key={parent.categoryCode} value={parent.categoryCode}>
                      {parent.categoryName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 p-5 bg-slate-50 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setNewCategoryName('');
                  setNewCategoryParentCode('');
                }}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                추가하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 수정 모달 */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50">
              <h3 className="text-lg font-bold text-slate-800">카테고리 수정</h3>
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingCategoryCode(null);
                  setEditingCategoryName('');
                  setEditingCategoryParentCode('');
                }}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  카테고리명
                </label>
                <input
                  type="text"
                  value={editingCategoryName}
                  onChange={(e) => setEditingCategoryName(e.target.value)}
                  placeholder="카테고리명을 입력하세요"
                  className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800 bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  상위 카테고리
                </label>
                {categories.some((parent) => parent.categoryCode === editingCategoryCode) ? (
                  <div className="text-sm font-medium text-slate-400 bg-slate-50 border border-slate-150 px-4 py-2 rounded-lg">
                    대분류 (변경 불가)
                  </div>
                ) : (
                  <select
                    value={editingCategoryParentCode}
                    onChange={(e) => setEditingCategoryParentCode(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                  >
                    {categories
                      .filter((parent) => parent.categoryCode !== editingCategoryCode)
                      .map((parent) => (
                        <option key={parent.categoryCode} value={parent.categoryCode}>
                          {parent.categoryName}
                        </option>
                      ))}
                  </select>
                )}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 p-5 bg-slate-50 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingCategoryCode(null);
                  setEditingCategoryName('');
                  setEditingCategoryParentCode('');
                }}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleUpdate}
                className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                수정 완료
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
