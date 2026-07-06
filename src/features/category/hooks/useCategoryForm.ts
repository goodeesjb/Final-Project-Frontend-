import React, { useState } from 'react';
import { createCategory, updateCategory, deleteCategory, restoreCategory } from '../api/category';
import type { Category } from '../../../types';

export function useCategoryForm(
  loadCategories: () => Promise<void>,
  addLog: (type: 'info' | 'success' | 'error', message: string) => void
) {
  // 등록용 상태
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newCategoryName, setNewCategoryName] = useState<string>('');
  const [newCategoryParentCode, setNewCategoryParentCode] = useState<string>('');

  // 수정용 상태
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editingCategoryCode, setEditingCategoryCode] = useState<number | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState<string>('');
  const [editingCategoryParentCode, setEditingCategoryParentCode] = useState<string>('');

  const [loadingForm, setLoadingForm] = useState<boolean>(false);

  const handleCreate = async () => {
    if (!newCategoryName.trim()) {
      alert('카테고리 이름을 입력해주세요.');
      return;
    }
    setLoadingForm(true);
    addLog('info', `신규 카테고리 [${newCategoryName.trim()}] 등록 요청 중...`);
    try {
      const parentCode = newCategoryParentCode.trim() ? Number(newCategoryParentCode) : null;
      const msg = await createCategory({
        categoryName: newCategoryName.trim(),
        parentCode: parentCode
      });
      addLog('success', `카테고리 등록 성공: ${msg}`);
      setShowCreateModal(false);
      setNewCategoryName('');
      setNewCategoryParentCode('');
      await loadCategories();
    } catch (err: any) {
      addLog('error', `카테고리 등록 실패: ${err.message}`);
    } finally {
      setLoadingForm(false);
    }
  };

  const handleEditOpen = (category: Category) => {
    setEditingCategoryCode(category.categoryCode);
    setEditingCategoryName(category.categoryName);
    setEditingCategoryParentCode(
      category.parentCode !== null && category.parentCode !== undefined 
        ? String(category.parentCode) 
        : ''
    );
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (editingCategoryCode === null) return;
    if (!editingCategoryName.trim()) {
      alert('카테고리 이름을 입력해주세요.');
      return;
    }
    setLoadingForm(true);
    addLog('info', `카테고리 ID ${editingCategoryCode} 수정 요청 중...`);
    try {
      const parentCode = editingCategoryParentCode.trim() ? Number(editingCategoryParentCode) : null;
      const msg = await updateCategory(editingCategoryCode, {
        categoryName: editingCategoryName.trim(),
        parentCode: parentCode
      });
      addLog('success', `카테고리 수정 성공: ${msg}`);
      setShowEditModal(false);
      setEditingCategoryCode(null);
      setEditingCategoryName('');
      setEditingCategoryParentCode('');
      await loadCategories();
    } catch (err: any) {
      addLog('error', `카테고리 수정 실패: ${err.message}`);
    } finally {
      setLoadingForm(false);
    }
  };

  const handleDelete = async (categoryCode: number, categoryName: string) => {
    if (!confirm(`정말로 카테고리 "${categoryName}"을 비활성화(삭제) 처리하시겠습니까?\n하위 중분류도 함께 잠기게 됩니다.`)) return;
    setLoadingForm(true);
    addLog('info', `카테고리 ID ${categoryCode} 비활성화 요청 중...`);
    try {
      await deleteCategory(categoryCode);
      addLog('success', `카테고리 [${categoryName}] 비활성화 완료.`);
      await loadCategories();
    } catch (err: any) {
      addLog('error', `카테고리 비활성화 실패: ${err.message}`);
    } finally {
      setLoadingForm(false);
    }
  };

  const handleRestore = async (categoryCode: number, categoryName: string) => {
    if (!confirm(`정말로 카테고리 "${categoryName}"을 활성화 상태로 복구하시겠습니까?`)) return;
    setLoadingForm(true);
    addLog('info', `카테고리 ID ${categoryCode} 활성화 복구 요청 중...`);
    try {
      const msg = await restoreCategory(categoryCode);
      addLog('success', `카테고리 [${categoryName}] 복구 완료: ${msg}`);
      await loadCategories();
    } catch (err: any) {
      addLog('error', `카테고리 복구 실패: ${err.message}`);
    } finally {
      setLoadingForm(false);
    }
  };

  return {
    showCreateModal,
    setShowCreateModal,
    newCategoryName,
    setNewCategoryName,
    newCategoryParentCode,
    setNewCategoryParentCode,
    showEditModal,
    setShowEditModal,
    editingCategoryCode,
    editingCategoryName,
    editingCategoryParentCode,
    setEditingCategoryParentCode,
    setEditingCategoryName,
    loadingForm,
    handleCreate,
    handleEditOpen,
    handleUpdate,
    handleDelete,
    handleRestore
  };
}
