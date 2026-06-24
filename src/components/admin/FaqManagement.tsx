import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X, Check, ChevronUp, ChevronDown } from 'lucide-react';
import { getFaqs, createFaq, updateFaq, deleteFaq, reorderFaqCategories } from '../../api/faq';
import type { FaqDto, FaqRequestDto } from '../../api/faq';

const EMPTY_FORM: FaqRequestDto = { category: '', question: '', answer: '', sortOrder: 0 };

export default function FaqManagement() {
  const [faqs, setFaqs] = useState<FaqDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FaqRequestDto>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setFaqs(await getFaqs());
      } catch { /* ignore */ }
      finally { setLoading(false); }
    }
    load();
  }, []);

  function openCreate() {
    setEditId(null);
    setForm(EMPTY_FORM);
    setError('');
    setShowForm(true);
  }

  function openEdit(faq: FaqDto) {
    setEditId(faq.faqId);
    setForm({ category: faq.category, question: faq.question, answer: faq.answer, sortOrder: faq.sortOrder });
    setError('');
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditId(null);
    setForm(EMPTY_FORM);
    setError('');
  }

  async function handleSave() {
    if (!form.category.trim() || !form.question.trim() || !form.answer.trim()) {
      setError('카테고리, 질문, 답변은 필수입니다.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editId !== null) {
        const updated = await updateFaq(editId, form);
        setFaqs(prev => prev.map(f => f.faqId === editId ? updated : f));
      } else {
        const created = await createFaq(form);
        setFaqs(prev => [...prev, created]);
      }
      closeForm();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCategoryReorder(catIdx: number, dir: -1 | 1) {
    const newOrder = [...categories];
    const swapIdx = catIdx + dir;
    [newOrder[catIdx], newOrder[swapIdx]] = [newOrder[swapIdx], newOrder[catIdx]];
    const orders = newOrder.map((cat, idx) => ({ category: cat, categoryOrder: idx }));
    try {
      await reorderFaqCategories(orders);
      const orderMap = Object.fromEntries(orders.map(o => [o.category, o.categoryOrder]));
      setFaqs(prev => prev.map(f => ({ ...f, categoryOrder: orderMap[f.category] ?? f.categoryOrder })));
    } catch { /* ignore */ }
  }

  async function handleDelete(faqId: number) {
    if (!window.confirm('이 FAQ를 삭제하시겠습니까?')) return;
    try {
      await deleteFaq(faqId);
      setFaqs(prev => prev.filter(f => f.faqId !== faqId));
    } catch { /* ignore */ }
  }

  const grouped = faqs.reduce((acc, faq) => {
    if (!acc[faq.category]) acc[faq.category] = [];
    acc[faq.category].push(faq);
    return acc;
  }, {} as Record<string, FaqDto[]>);
  Object.values(grouped).forEach(items => items.sort((a, b) => a.sortOrder - b.sortOrder));
  const categories = Object.keys(grouped).sort((a, b) =>
    (grouped[a][0]?.categoryOrder ?? 0) - (grouped[b][0]?.categoryOrder ?? 0)
  );

  const inputCls = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400';

  if (loading) return <div className="text-center py-16 text-slate-400 text-sm">불러오는 중...</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-base font-bold text-slate-800">자주 묻는 질문 관리</h2>
          <p className="text-xs text-slate-400 mt-0.5">총 {faqs.length}개</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-1.5 px-4 py-2 bg-sky-600 text-white text-sm font-medium rounded-lg hover:bg-sky-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          FAQ 추가
        </button>
      </div>

      {/* 폼 */}
      {showForm && (
        <div className="mb-6 bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-sm font-bold text-slate-700">{editId ? 'FAQ 수정' : 'FAQ 추가'}</h3>
            <button onClick={closeForm}><X className="w-4 h-4 text-slate-400 hover:text-slate-600" /></button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">카테고리 *</label>
              <input
                type="text"
                placeholder="예: 배송, 결제, 회원"
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">정렬 순서</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={e => setForm(f => ({ ...f, sortOrder: Number(e.target.value) }))}
                className={inputCls}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">질문 *</label>
            <input
              type="text"
              placeholder="질문을 입력하세요"
              value={form.question}
              onChange={e => setForm(f => ({ ...f, question: e.target.value }))}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">답변 *</label>
            <textarea
              placeholder="답변을 입력하세요"
              value={form.answer}
              onChange={e => setForm(f => ({ ...f, answer: e.target.value }))}
              rows={3}
              className={inputCls + ' resize-none'}
            />
          </div>
          {error && <p className="text-red-500 text-xs">{error}</p>}
          <div className="flex justify-end gap-2">
            <button onClick={closeForm} className="px-4 py-2 text-sm text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-100">취소</button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 disabled:opacity-50"
            >
              <Check className="w-4 h-4" />
              {saving ? '저장 중...' : '저장'}
            </button>
          </div>
        </div>
      )}

      {/* 목록 */}
      {faqs.length === 0 ? (
        <div className="text-center py-16 text-slate-400 text-sm">등록된 FAQ가 없습니다.</div>
      ) : (
        <div className="space-y-5">
          {categories.map((category, catIdx) => (
            <div key={category}>
              <div className="flex items-center gap-2 mb-2 px-1">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex-1">{category}</h3>
                <div className="flex gap-0.5">
                  <button
                    onClick={() => handleCategoryReorder(catIdx, -1)}
                    disabled={catIdx === 0}
                    className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded disabled:opacity-0 transition-colors"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleCategoryReorder(catIdx, 1)}
                    disabled={catIdx === categories.length - 1}
                    className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded disabled:opacity-0 transition-colors"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                {grouped[category].map((faq, idx) => (
                  <div key={faq.faqId} className={`px-5 py-4 ${idx < grouped[category].length - 1 ? 'border-b border-slate-100' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-700">Q. {faq.question}</p>
                        <p className="text-sm text-slate-500 mt-1 leading-relaxed">A. {faq.answer}</p>
                      </div>
                      <div className="flex gap-1.5 flex-shrink-0">
                        <button
                          onClick={() => openEdit(faq)}
                          className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(faq.faqId)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
