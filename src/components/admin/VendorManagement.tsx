import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { fetchVendors, createVendor, updateVendor, deleteVendor } from '@/features/vendor/api/vendor';
import type { Vendor, VendorRequest } from '@/types';

const EMPTY: VendorRequest = { vendorName: '', vendorTel: '' };

export default function VendorManagement() {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState<VendorRequest>(EMPTY);

  const [editId, setEditId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<VendorRequest>(EMPTY);

  async function load() {
    setLoading(true); setError('');
    try { setVendors(await fetchVendors()); }
    catch (e: any) { setError(e.message ?? '조회 실패'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function handleCreate() {
    try {
      await createVendor(createForm);
      setShowCreate(false); setCreateForm(EMPTY); load();
    } catch (e: any) { alert(e.message); }
  }

  async function handleUpdate() {
    if (editId == null) return;
    try { await updateVendor(editId, editForm); setEditId(null); load(); }
    catch (e: any) { alert(e.message); }
  }

  async function handleDelete(id: number) {
    if (!confirm('업체를 삭제하시겠습니까?')) return;
    try { await deleteVendor(id); load(); }
    catch (e: any) { alert(e.message); }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-slate-800">업체 관리</h2>
        <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-sky-600 text-white text-sm rounded-lg hover:bg-sky-700">
          + 업체 추가
        </button>
      </div>

      {showCreate && (
        <div className="mb-4 p-4 border border-sky-200 rounded-lg bg-sky-50 flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">업체명</label>
            <input
              className="border border-slate-300 rounded px-2 py-1 text-sm"
              value={createForm.vendorName}
              onChange={e => setCreateForm(f => ({ ...f, vendorName: e.target.value }))}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">연락처</label>
            <input
              className="border border-slate-300 rounded px-2 py-1 text-sm"
              value={createForm.vendorTel}
              onChange={e => setCreateForm(f => ({ ...f, vendorTel: e.target.value }))}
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
              <th className="py-2 px-3 font-medium">ID</th>
              <th className="py-2 px-3 font-medium">업체명</th>
              <th className="py-2 px-3 font-medium">연락처</th>
              <th className="py-2 px-3 font-medium">상태</th>
              <th className="py-2 px-3 font-medium">관리</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map(v => (
              <tr key={v.vendorId} className="border-b border-slate-100 hover:bg-slate-50">
                <td className="py-2 px-3 text-slate-400">{v.vendorId}</td>
                <td className="py-2 px-3 font-medium">
                  {editId === v.vendorId
                    ? <input className="border border-sky-300 rounded px-2 py-0.5 text-sm w-28" value={editForm.vendorName} onChange={e => setEditForm(f => ({ ...f, vendorName: e.target.value }))} />
                    : v.vendorName}
                </td>
                <td className="py-2 px-3 text-slate-500">
                  {editId === v.vendorId
                    ? <input className="border border-sky-300 rounded px-2 py-0.5 text-sm w-32" value={editForm.vendorTel} onChange={e => setEditForm(f => ({ ...f, vendorTel: e.target.value }))} />
                    : v.vendorTel ?? '-'}
                </td>
                <td className="py-2 px-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${v.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                    {v.status === 'ACTIVE' ? '활성' : '비활성'}
                  </span>
                </td>
                <td className="py-2 px-3 flex gap-2">
                  {editId === v.vendorId ? (
                    <>
                      <button onClick={handleUpdate} className="text-sky-600 text-xs hover:underline">저장</button>
                      <button onClick={() => setEditId(null)} className="text-slate-400 text-xs hover:underline">취소</button>
                    </>
                  ) : (
                    <>
                      <button onClick={() => { setEditId(v.vendorId); setEditForm({ vendorName: v.vendorName, vendorTel: v.vendorTel ?? '' }); }} className="p-1.5 text-sky-600 hover:bg-sky-50 rounded" title="수정"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(v.vendorId)} className="p-1.5 text-red-500 hover:bg-red-50 rounded" title="삭제"><Trash2 className="w-4 h-4" /></button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {!loading && vendors.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-slate-400 text-sm">등록된 업체가 없습니다.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
