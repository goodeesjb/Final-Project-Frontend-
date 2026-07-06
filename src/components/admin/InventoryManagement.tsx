import { useState, useEffect } from 'react';
import { Plus, Pencil, X, AlertTriangle } from 'lucide-react';
import type { Inventory, InventoryCreateRequest, InventoryUpdateRequest, InventoryHistory } from '@/types';
import { fetchInventoryList, createInventory, updateInventory, fetchInOutHistory, fetchDisposalHistory } from '@/features/inventory/api/inventory';

type Tab = 'list' | 'inout' | 'disposal';

const CHANGE_TYPE_LABEL: Record<string, string> = { IN: '입고', OUT: '출고', DIS: '폐기', ADJ: '수동조정' };
const CHANGE_TYPE_COLOR: Record<string, string> = {
  IN: 'bg-green-100 text-green-700',
  OUT: 'bg-blue-100 text-blue-700',
  DIS: 'bg-red-100 text-red-700',
  ADJ: 'bg-yellow-100 text-yellow-700',
};

export default function InventoryManagement() {
  const [tab, setTab] = useState<Tab>('list');
  const [inventories, setInventories] = useState<Inventory[]>([]);
  const [history, setHistory] = useState<InventoryHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModal, setCreateModal] = useState(false);
  const [editTarget, setEditTarget] = useState<Inventory | null>(null);
  const [error, setError] = useState('');

  const [createForm, setCreateForm] = useState<InventoryCreateRequest>({
    productOptionId: 0, stockQuantity: 0, safetyQuantity: 0, expirationDate: null,
  });
  const [updateForm, setUpdateForm] = useState<InventoryUpdateRequest>({
    stockQuantity: 0, safetyQuantity: 0, expirationDate: null, changeType: 'ADJ', note: '',
  });

  const loadList = () => {
    setLoading(true);
    fetchInventoryList().then(setInventories).catch(e => setError(e.message)).finally(() => setLoading(false));
  };

  const loadHistory = (type: 'inout' | 'disposal') => {
    setLoading(true);
    const fn = type === 'inout' ? fetchInOutHistory : fetchDisposalHistory;
    fn().then(setHistory).catch(e => setError(e.message)).finally(() => setLoading(false));
  };

  useEffect(() => {
    if (tab === 'list') loadList();
    else loadHistory(tab);
  }, [tab]);

  const handleCreate = async () => {
    try {
      await createInventory(createForm);
      setCreateModal(false);
      loadList();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : '오류 발생'); }
  };

  const openEdit = (inv: Inventory) => {
    setUpdateForm({
      stockQuantity: inv.stockQuantity,
      safetyQuantity: inv.safetyQuantity,
      expirationDate: inv.expirationDate,
      changeType: 'ADJ',
      note: '',
    });
    setEditTarget(inv);
    setError('');
  };

  const handleUpdate = async () => {
    if (!editTarget) return;
    try {
      await updateInventory(editTarget.inventoryId, updateForm);
      setEditTarget(null);
      loadList();
    } catch (e: unknown) { setError(e instanceof Error ? e.message : '오류 발생'); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-800">재고 관리</h2>
        {tab === 'list' && (
          <button onClick={() => { setCreateModal(true); setError(''); }} className="flex items-center gap-2 px-4 py-2 bg-sky-500 text-white rounded-lg text-sm font-semibold hover:bg-sky-600">
            <Plus className="w-4 h-4" /> 재고 등록
          </button>
        )}
      </div>

      {/* 탭 */}
      <div className="flex gap-1 mb-6 border-b border-slate-200">
        {([['list', '재고 목록'], ['inout', '입출고 내역'], ['disposal', '폐기 내역']] as [Tab, string][]).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2 text-sm font-semibold border-b-2 -mb-px transition-colors ${tab === key ? 'border-sky-500 text-sky-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {error && !createModal && !editTarget && (
        <p className="text-red-500 text-sm mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</p>
      )}

      {loading ? <p className="text-slate-500 text-sm">불러오는 중...</p> : (
        <>
          {/* 재고 목록 */}
          {tab === 'list' && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">재고 ID</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">상품명</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">옵션명</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">재고수량</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">안전재고</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">유통기한</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">상태</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">관리</th>
                  </tr>
                </thead>
                <tbody>
                  {inventories.map(inv => (
                    <tr key={inv.inventoryId} className={`border-b border-slate-100 hover:bg-slate-50 ${inv.lowStock ? 'bg-red-50' : ''}`}>
                      <td className="px-4 py-3 text-slate-500">{inv.inventoryId}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{inv.productName}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{inv.optionName ?? '-'}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{inv.stockQuantity.toLocaleString()}</td>
                      <td className="px-4 py-3 text-slate-600">{inv.safetyQuantity.toLocaleString()}</td>
                      <td className="px-4 py-3 text-slate-600">{inv.expirationDate ?? '-'}</td>
                      <td className="px-4 py-3">
                        {inv.lowStock ? (
                          <span className="flex items-center gap-1 text-red-600 text-xs font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5" /> 부족
                          </span>
                        ) : (
                          <span className="text-green-600 text-xs font-semibold">정상</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button onClick={() => openEdit(inv)} className="p-1.5 text-sky-600 hover:bg-sky-50 rounded"><Pencil className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))}
                  {inventories.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">등록된 재고가 없습니다.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* 입출고 / 폐기 내역 */}
          {(tab === 'inout' || tab === 'disposal') && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">이력 ID</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">상품명</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">옵션명</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">구분</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">변동수량</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">변동 전</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">변동 후</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">비고</th>
                    <th className="text-left px-4 py-3 text-slate-600 font-semibold">일시</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map(h => (
                    <tr key={h.historyId} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500">{h.historyId}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{h.productName}</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{h.optionName ?? '-'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${CHANGE_TYPE_COLOR[h.changeType]}`}>
                          {CHANGE_TYPE_LABEL[h.changeType]}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{h.changeQuantity > 0 ? '+' : ''}{h.changeQuantity}</td>
                      <td className="px-4 py-3 text-slate-600">{h.beforeQuantity}</td>
                      <td className="px-4 py-3 text-slate-600">{h.afterQuantity}</td>
                      <td className="px-4 py-3 text-slate-500">{h.note ?? '-'}</td>
                      <td className="px-4 py-3 text-slate-500">{h.createdAt.slice(0, 16).replace('T', ' ')}</td>
                    </tr>
                  ))}
                  {history.length === 0 && (
                    <tr><td colSpan={9} className="px-4 py-8 text-center text-slate-400">내역이 없습니다.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* 재고 등록 모달 */}
      {createModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">재고 등록</h3>
              <button onClick={() => setCreateModal(false)}><X className="w-5 h-5 text-slate-500" /></button>
            </div>
            {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
            <div className="space-y-3">
              <Field label="상품 옵션 ID *"><input type="number" min={1} className="input-base" value={createForm.productOptionId || ''} onChange={e => setCreateForm({...createForm, productOptionId: +e.target.value})} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="재고수량"><input type="number" min={0} className="input-base" value={createForm.stockQuantity} onChange={e => setCreateForm({...createForm, stockQuantity: +e.target.value})} /></Field>
                <Field label="안전재고수량"><input type="number" min={0} className="input-base" value={createForm.safetyQuantity} onChange={e => setCreateForm({...createForm, safetyQuantity: +e.target.value})} /></Field>
              </div>
              <Field label="유통기한"><input type="date" className="input-base" value={createForm.expirationDate ?? ''} onChange={e => setCreateForm({...createForm, expirationDate: e.target.value || null})} /></Field>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setCreateModal(false)} className="px-4 py-2 text-sm rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">취소</button>
              <button onClick={handleCreate} className="px-4 py-2 text-sm rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold">등록</button>
            </div>
          </div>
        </div>
      )}

      {/* 재고 수정 모달 */}
      {editTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-lg">재고 수정</h3>
              <button onClick={() => setEditTarget(null)}><X className="w-5 h-5 text-slate-500" /></button>
            </div>
            <p className="text-xs text-slate-500 mb-4">{editTarget.productName} (상품 ID: {editTarget.productId})</p>
            {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="재고수량"><input type="number" min={0} className="input-base" value={updateForm.stockQuantity} onChange={e => setUpdateForm({...updateForm, stockQuantity: +e.target.value})} /></Field>
                <Field label="안전재고수량"><input type="number" min={0} className="input-base" value={updateForm.safetyQuantity} onChange={e => setUpdateForm({...updateForm, safetyQuantity: +e.target.value})} /></Field>
              </div>
              <Field label="유통기한"><input type="date" className="input-base" value={updateForm.expirationDate ?? ''} onChange={e => setUpdateForm({...updateForm, expirationDate: e.target.value || null})} /></Field>
              <Field label="변동 유형 *">
                <select className="input-base" value={updateForm.changeType} onChange={e => setUpdateForm({...updateForm, changeType: e.target.value as 'IN'|'OUT'|'DIS'|'ADJ'})}>
                  <option value="IN">입고</option>
                  <option value="OUT">출고</option>
                  <option value="DIS">폐기</option>
                  <option value="ADJ">수동조정</option>
                </select>
              </Field>
              <Field label="비고"><input className="input-base" value={updateForm.note} onChange={e => setUpdateForm({...updateForm, note: e.target.value})} /></Field>
            </div>
            <div className="flex justify-end gap-2 mt-5">
              <button onClick={() => setEditTarget(null)} className="px-4 py-2 text-sm rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700">취소</button>
              <button onClick={handleUpdate} className="px-4 py-2 text-sm rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-semibold">저장</button>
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
