import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import type { Popup, PopupRequest } from '@/types';
import { fetchAllPopups, createPopup, updatePopup, deletePopup } from '../api/popup';

const EMPTY: PopupRequest = {
  title: '', imageUrl: '', linkUrl: '', popupStatus: 'INACTIVE',
  width: 420, height: 500, closeType: 'SIMPLE', sortOrder: 0,
  startAt: null, endAt: null,
};

function toLocalInput(dt: string | null | unknown): string {
  if (!dt || typeof dt !== 'string') return '';
  return dt.slice(0, 16);
}
function toApiDt(val: string | null | unknown): string | null {
  if (!val || typeof val !== 'string' || val.trim() === '') return null;
  return val.length >= 19 ? val.slice(0, 19) : val + ':00';
}

export default function PopupManagement() {
  const [popups, setPopups] = useState<Popup[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<'create' | 'edit' | null>(null);
  const [form, setForm] = useState<PopupRequest>(EMPTY);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    fetchAllPopups().then(setPopups).catch(e => setError(e.message)).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => { setForm(EMPTY); setModal('create'); setError(''); };
  const openEdit = (p: Popup) => {
    setForm({
      title: p.title, imageUrl: p.imageUrl, linkUrl: p.linkUrl ?? '',
      popupStatus: p.popupStatus, width: p.width, height: p.height,
      closeType: p.closeType, sortOrder: p.sortOrder,
      startAt: p.startAt, endAt: p.endAt,
    });
    setEditId(p.popupId);
    setModal('edit');
    setError('');
  };

  const handleSubmit = async () => {
    try {
      const dto = { ...form, startAt: toApiDt(form.startAt ?? ''), endAt: toApiDt(form.endAt ?? '') };
      if (modal === 'create') await createPopup(dto);
      else if (modal === 'edit' && editId) await updatePopup(editId, dto);
      setModal(null);
      load();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : '오류 발생'); }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try { await deletePopup(deleteId); setDeleteId(null); load(); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : '삭제 실패'); setDeleteId(null); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-800">팝업 관리</h2>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-sky-500 text-white rounded-lg text-sm font-semibold hover:bg-sky-600">
          <Plus className="w-4 h-4" /> 팝업 등록
        </button>
      </div>

      {loading ? <p className="text-slate-500 text-sm">불러오는 중...</p> : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">ID</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">제목</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">상태</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">크기</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">닫기 방식</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">정렬</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">시작일</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">종료일</th>
                <th className="text-left px-4 py-3 text-slate-600 font-semibold">관리</th>
              </tr>
            </thead>
            <tbody>
              {popups.map(p => (
                <tr key={p.popupId} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-4 py-3 text-slate-500">{p.popupId}</td>
                  <td className="px-4 py-3 font-medium text-slate-800">{p.title}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${p.popupStatus === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                      {p.popupStatus === 'ACTIVE' ? '활성' : '비활성'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.width}×{p.height}</td>
                  <td className="px-4 py-3 text-slate-600">{p.closeType === 'SIMPLE' ? '단순 닫기' : '오늘 하루 안 보기'}</td>
                  <td className="px-4 py-3 text-slate-600">{p.sortOrder}</td>
                  <td className="px-4 py-3 text-slate-600">{p.startAt ? p.startAt.slice(0, 10) : '-'}</td>
                  <td className="px-4 py-3 text-slate-600">{p.endAt ? p.endAt.slice(0, 10) : '-'}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 text-sky-600 hover:bg-sky-50 rounded"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => setDeleteId(p.popupId)} className="p-1.5 text-red-500 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {popups.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">등록된 팝업이 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* 등록/수정 모달 */}
      {modal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">{modal === 'create' ? '팝업 등록' : '팝업 수정'}</h3>
              <button onClick={() => setModal(null)}><X className="w-5 h-5 text-slate-500" /></button>
            </div>
            {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
            <div className="space-y-3">
              <Field label="제목 *"><input className="input-base" value={form.title} onChange={e => setForm({...form, title: e.target.value})} /></Field>
              <Field label="이미지 URL *"><input className="input-base" value={form.imageUrl} onChange={e => setForm({...form, imageUrl: e.target.value})} /></Field>
              <Field label="링크 URL"><input className="input-base" value={form.linkUrl} onChange={e => setForm({...form, linkUrl: e.target.value})} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="상태 *">
                  <select className="input-base" value={form.popupStatus} onChange={e => setForm({...form, popupStatus: e.target.value as 'ACTIVE'|'INACTIVE'})}>
                    <option value="INACTIVE">비활성</option>
                    <option value="ACTIVE">활성</option>
                  </select>
                </Field>
                <Field label="닫기 방식 *">
                  <select className="input-base" value={form.closeType} onChange={e => setForm({...form, closeType: e.target.value as 'SIMPLE'|'HIDE_TODAY'})}>
                    <option value="SIMPLE">단순 닫기</option>
                    <option value="HIDE_TODAY">오늘 하루 안 보기</option>
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Field label="너비 *"><input type="number" min={1} className="input-base" value={form.width} onChange={e => setForm({...form, width: +e.target.value})} /></Field>
                <Field label="높이 *"><input type="number" min={1} className="input-base" value={form.height} onChange={e => setForm({...form, height: +e.target.value})} /></Field>
                <Field label="정렬순서"><input type="number" min={0} className="input-base" value={form.sortOrder} onChange={e => setForm({...form, sortOrder: +e.target.value})} /></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="시작일시"><input type="datetime-local" className="input-base" value={toLocalInput(form.startAt)} onChange={e => setForm({...form, startAt: e.target.value})} /></Field>
                <Field label="종료일시"><input type="datetime-local" className="input-base" value={toLocalInput(form.endAt)} onChange={e => setForm({...form, endAt: e.target.value})} /></Field>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setModal(null)} className="px-4 py-2 text-sm rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">취소</button>
              <button onClick={handleSubmit} className="px-4 py-2 text-sm rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold">저장</button>
            </div>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 shadow-xl w-80">
            <h3 className="font-bold text-lg mb-2">팝업 삭제</h3>
            <p className="text-slate-600 text-sm mb-4">정말 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-sm rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">취소</button>
              <button onClick={handleDelete} className="px-4 py-2 text-sm rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold">삭제</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
      {children}
    </div>
  );
}
