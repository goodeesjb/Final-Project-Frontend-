import { useEffect, useState } from 'react';
import { Pencil, Trash2, X } from 'lucide-react';
import { fetchCategoryTreeAdmin, createCategory, updateCategory, deleteCategory } from '@/features/category/api/category';
import type { Category, CategoryCreateRequest, CategoryUpdateRequest } from '@/types';

function flattenTree(list: Category[], depth = 0): Array<Category & { depth: number }> {
  return list.flatMap(c => [
    { ...c, depth },
    ...flattenTree(c.subCategory ?? [], depth + 1),
  ]);
}

interface EditModal {
  categoryCode: number;
  categoryName: string;
  parentCode: number | null;
  status: string | null;
}

export default function CategoryManagement() {
  const [rows, setRows] = useState<Array<Category & { depth: number }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<CategoryCreateRequest>({ categoryName: '', parentCode: null });

  const [editModal, setEditModal] = useState<EditModal | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const tree = await fetchCategoryTreeAdmin();
      setRows(flattenTree(tree));
    } catch (e: any) {
      setError(e.message ?? '조회 실패');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate() {
    try {
      await createCategory(createForm);
      setShowCreate(false);
      setCreateForm({ categoryName: '', parentCode: null });
      load();
    } catch (e: any) { alert(e.message); }
  }

  async function handleEditSave() {
    if (!editModal) return;
    setSaving(true);
    try {
      const original = rows.find(r => r.categoryCode === editModal.categoryCode);

      // 이름/부모코드 변경
      const dto: CategoryUpdateRequest = {
        categoryName: editModal.categoryName,
        parentCode: editModal.parentCode,
      };
      await updateCategory(editModal.categoryCode, dto);

      // 상태 변경
      if (original && original.status !== editModal.status) {
        if (editModal.status === 'DELETED') {
          // 활성 → 비활성: delete(soft) 호출
          await deleteCategory(editModal.categoryCode);
        } else if (editModal.status === 'ACTIVE') {
          // 비활성 → 활성: 같은 이름으로 POST(복구 로직)
          await createCategory({ categoryName: editModal.categoryName, parentCode: editModal.parentCode });
        }
      }

      setEditModal(null);
      load();
    } catch (e: any) {
      alert(e.message ?? '저장 실패');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(code: number) {
    if (!confirm('카테고리를 삭제하시겠습니까?')) return;
    try { await deleteCategory(code); load(); }
    catch (e: any) { alert(e.message); }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-800">카테고리 관리</h2>
        <button
          onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-sky-600 text-white text-sm rounded-lg hover:bg-sky-700"
        >+ 카테고리 추가</button>
      </div>

      {showCreate && (
        <div className="mb-4 p-4 border border-sky-200 rounded-lg bg-sky-50 flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">카테고리명</label>
            <input
              className="border border-slate-300 rounded px-2 py-1 text-sm"
              value={createForm.categoryName}
              onChange={e => setCreateForm(f => ({ ...f, categoryName: e.target.value }))}
              placeholder="카테고리명"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">부모 카테고리 코드</label>
            <input
              className="border border-slate-300 rounded px-2 py-1 text-sm w-28"
              type="number"
              value={createForm.parentCode ?? ''}
              onChange={e => setCreateForm(f => ({ ...f, parentCode: e.target.value ? Number(e.target.value) : null }))}
              placeholder="없으면 비워두기"
            />
          </div>
          <button onClick={handleCreate} className="px-3 py-1.5 bg-sky-600 text-white text-sm rounded hover:bg-sky-700">등록</button>
          <button onClick={() => setShowCreate(false)} className="px-3 py-1.5 text-slate-600 text-sm rounded hover:bg-slate-100">취소</button>
        </div>
      )}

      {loading && <p className="text-slate-400 text-sm">로딩 중...</p>}
      {error && <p className="text-red-500 text-sm">{error}</p>}

      <div className="overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500">
              <th className="py-2 px-3 font-medium">코드</th>
              <th className="py-2 px-3 font-medium">카테고리명</th>
              <th className="py-2 px-3 font-medium">부모코드</th>
              <th className="py-2 px-3 font-medium">상태</th>
              <th className="py-2 px-3 font-medium">관리</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.categoryCode} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-400">{row.categoryCode}</td>
                <td className="py-2 px-3 font-medium">
                  {row.depth > 0 && <span className="text-slate-300 mr-1">{'└'.padStart(row.depth * 2, ' ')}</span>}
                  {row.categoryName}
                </td>
                <td className="py-2 px-3 text-slate-500">{row.parentCode ?? '-'}</td>
                <td className="py-2 px-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                    row.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                  }`}>
                    {row.status === 'ACTIVE' ? '활성' : '비활성'}
                  </span>
                </td>
                <td className="py-2 px-3 flex gap-2">
                  <button
                    onClick={() => setEditModal({
                      categoryCode: row.categoryCode,
                      categoryName: row.categoryName,
                      parentCode: row.parentCode,
                      status: row.status,
                    })}
                    className="p-1.5 text-sky-600 hover:bg-sky-50 rounded"
                    title="수정"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(row.categoryCode)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded"
                    title="삭제"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 수정 모달 */}
      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-bold text-slate-800">카테고리 수정</h3>
              <button onClick={() => setEditModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">카테고리명</label>
                <input
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  value={editModal.categoryName}
                  onChange={e => setEditModal(m => m && ({ ...m, categoryName: e.target.value }))}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">부모 카테고리 코드</label>
                <input
                  type="number"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  value={editModal.parentCode ?? ''}
                  onChange={e => setEditModal(m => m && ({ ...m, parentCode: e.target.value ? Number(e.target.value) : null }))}
                  placeholder="없으면 비워두기 (최상위 카테고리)"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">상태</label>
                <select
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
                  value={editModal.status ?? 'ACTIVE'}
                  onChange={e => setEditModal(m => m && ({ ...m, status: e.target.value }))}
                >
                  <option value="ACTIVE">활성</option>
                  <option value="DELETED">비활성</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => setEditModal(null)}
                className="px-4 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                취소
              </button>
              <button
                onClick={handleEditSave}
                disabled={saving}
                className="px-4 py-2 text-sm bg-sky-600 text-white rounded-lg hover:bg-sky-700 disabled:opacity-50"
              >
                {saving ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
