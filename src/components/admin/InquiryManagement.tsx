import { useState, useEffect } from 'react';
import { ChevronLeft, Circle } from 'lucide-react';
import { getInquiries, answerInquiry } from '../../api/inquiry';
import type { InquiryItem } from '../../api/inquiry';

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('ko-KR', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

const STATUS_META = {
  PENDING:  { label: '답변 대기', color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
  ANSWERED: { label: '답변 완료', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
};

export default function InquiryManagement() {
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<InquiryItem | null>(null);
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'ANSWERED'>('ALL');
  const [answer, setAnswer] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    async function fetchList() {
      setLoading(true);
      setError('');
      try {
        const status = filter === 'ALL' ? undefined : filter;
        const data = await getInquiries(status);
        setInquiries(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : '목록을 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    }
    fetchList();
  }, [filter]);

  function handleSelect(inq: InquiryItem) {
    setSelected(inq);
    setAnswer(inq.answer ?? '');
    setSaveMsg('');
  }

  async function handleAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !answer.trim()) return;
    setSaving(true);
    setSaveMsg('');
    try {
      await answerInquiry(selected.inquiryId, answer.trim());
      const updated: InquiryItem = {
        ...selected,
        status: 'ANSWERED',
        answer: answer.trim(),
        answeredAt: new Date().toISOString(),
      };
      setInquiries(prev => prev.map(i => i.inquiryId === selected.inquiryId ? updated : i));
      setSelected(updated);
      setSaveMsg('답변이 저장되었습니다.');
    } catch (err: unknown) {
      setSaveMsg(err instanceof Error ? err.message : '저장에 실패했습니다.');
    } finally {
      setSaving(false);
    }
  }

  const pendingCount = inquiries.filter(i => i.status === 'PENDING').length;

  if (selected) {
    const meta = STATUS_META[selected.status];
    return (
      <div>
        <button
          onClick={() => { setSelected(null); setAnswer(''); setSaveMsg(''); }}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800 mb-5 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          목록으로
        </button>

        <div className="space-y-5">
          <div className="border border-slate-200 rounded-xl p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="text-xs text-slate-400 font-medium">{selected.type}</span>
                <h3 className="text-base font-bold text-slate-800 mt-0.5">{selected.title}</h3>
              </div>
              <span className={`flex-shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full border ${meta.bg} ${meta.color}`}>
                {meta.label}
              </span>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm mb-4 border-t border-slate-100 pt-4">
              <div className="flex gap-2"><dt className="text-slate-400 w-14 flex-shrink-0">이름</dt><dd className="text-slate-700">{selected.name}</dd></div>
              <div className="flex gap-2"><dt className="text-slate-400 w-14 flex-shrink-0">이메일</dt><dd className="text-slate-700">{selected.email}</dd></div>
              <div className="flex gap-2 col-span-2">
                <dt className="text-slate-400 w-14 flex-shrink-0">접수일</dt>
                <dd className="text-slate-700">{fmtDate(selected.createdAt)}</dd>
              </div>
            </dl>
            <div className="bg-slate-50 rounded-lg px-4 py-3">
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{selected.content}</p>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-5">
            <h4 className="text-sm font-bold text-slate-800 mb-3">
              {selected.status === 'ANSWERED' ? '답변 내용' : '답변 작성'}
              {selected.answeredAt && (
                <span className="ml-2 text-xs font-normal text-slate-400">{fmtDate(selected.answeredAt)}</span>
              )}
            </h4>
            <form onSubmit={handleAnswer}>
              <textarea
                value={answer}
                onChange={e => setAnswer(e.target.value)}
                rows={6}
                placeholder="답변을 입력하세요..."
                className="w-full border border-slate-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none"
                required
              />
              {saveMsg && (
                <p className={`text-xs mt-2 ${saveMsg.includes('실패') ? 'text-red-500' : 'text-emerald-600'}`}>
                  {saveMsg}
                </p>
              )}
              <div className="flex justify-end mt-3">
                <button
                  type="submit"
                  disabled={saving || !answer.trim()}
                  className="px-5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold rounded-lg disabled:opacity-50 transition-colors"
                >
                  {saving ? '저장 중...' : selected.status === 'ANSWERED' ? '답변 수정' : '답변 등록'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-bold text-slate-800">1:1 문의 관리</h2>
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full">
              미답변 {pendingCount}
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          {(['ALL', 'PENDING', 'ANSWERED'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                filter === f ? 'bg-sky-600 text-white' : 'text-slate-500 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {f === 'ALL' ? '전체' : STATUS_META[f].label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-slate-400 text-sm">불러오는 중...</div>
      ) : error ? (
        <div className="text-center py-16 text-red-500 text-sm">{error}</div>
      ) : inquiries.length === 0 ? (
        <div className="text-center py-16 text-slate-400 text-sm">문의 내역이 없습니다.</div>
      ) : (
        <div className="space-y-2">
          {inquiries.map(inq => {
            const meta = STATUS_META[inq.status];
            return (
              <button
                key={inq.inquiryId}
                onClick={() => handleSelect(inq)}
                className="w-full text-left border border-slate-200 rounded-xl px-5 py-4 hover:border-sky-300 hover:bg-sky-50/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-slate-400">{inq.type}</span>
                      {inq.status === 'PENDING' && (
                        <Circle className="w-1.5 h-1.5 fill-red-500 text-red-500" />
                      )}
                    </div>
                    <p className="text-sm font-semibold text-slate-800 truncate">{inq.title}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{inq.content}</p>
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full border ${meta.bg} ${meta.color}`}>
                      {meta.label}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-1.5">{inq.name} · {fmtDate(inq.createdAt)}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
