import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, MessageSquare, Phone, Mail, Clock, ClipboardList } from 'lucide-react';
import { useLocation } from 'wouter';
import Header from '../components/Header';
import { createInquiry, getMyInquiries } from '@/features/inquiry/api/inquiry';
import type { InquiryItem } from '@/features/inquiry/api/inquiry';
import { getFaqs } from '@/features/faq/api/faq';
import type { FaqDto } from '@/features/faq/api/faq';

const INQUIRY_TYPES = ['배송 문의', '상품 문의', '결제 / 환불 문의', '교환 / 반품', '회원 / 계정 문의', '기타'];

const INIT_FORM = { type: '', name: '', email: '', title: '', content: '' };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

const STATUS_LABEL: Record<string, string> = { PENDING: '답변 대기', ANSWERED: '답변 완료' };
const STATUS_CLS: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-600 border-amber-200',
  ANSWERED: 'bg-emerald-50 text-emerald-600 border-emerald-200',
};

export default function CustomerServicePage() {
  const [, navigate] = useLocation();
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'faq' | 'inquiry' | 'myInquiry'>('faq');

  const [form, setForm] = useState(INIT_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [faqs, setFaqs] = useState<FaqDto[]>([]);
  const [faqLoading, setFaqLoading] = useState(false);

  const [myList, setMyList] = useState<InquiryItem[]>([]);
  const [myLoading, setMyLoading] = useState(false);
  const [myError, setMyError] = useState('');
  const [openInquiry, setOpenInquiry] = useState<number | null>(null);

  const loginId = (() => {
    try { return JSON.parse(localStorage.getItem('grmarket_user') ?? '{}').loginId ?? ''; }
    catch { return ''; }
  })();

  useEffect(() => {
    if (activeTab !== 'faq') return;
    async function load() {
      setFaqLoading(true);
      try {
        setFaqs(await getFaqs());
      } catch { /* ignore */ }
      finally { setFaqLoading(false); }
    }
    load();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'myInquiry' || !loginId) return;
    async function load() {
      setMyLoading(true);
      setMyError('');
      try {
        setMyList(await getMyInquiries(loginId));
      } catch (e) {
        setMyError(e instanceof Error ? e.message : '불러오지 못했습니다.');
      } finally {
        setMyLoading(false);
      }
    }
    load();
  }, [activeTab, loginId]);

  function handleFaqToggle(key: string) {
    setOpenFaq(prev => (prev === key ? null : key));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!form.type) { setError('문의 유형을 선택해주세요.'); return; }
    setLoading(true);
    try {
      await createInquiry({ ...form, loginId: loginId || undefined });
      setSubmitted(true);
      setForm(INIT_FORM);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '문의 접수에 실패했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  }

  const inputCls = 'w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400';

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      {/* 히어로 */}
      <div className="bg-gradient-to-br from-sky-600 to-emerald-500 text-white py-12 px-4 text-center">
        <h1 className="text-2xl font-bold mb-1">고객센터</h1>
        <p className="text-sky-100 text-sm">무엇이든 도와드리겠습니다</p>

        <div className="flex justify-center gap-6 mt-8 flex-wrap">
          <div className="flex items-center gap-2 bg-white/20 rounded-xl px-5 py-3 text-sm">
            <Phone className="w-4 h-4" />
            <div className="text-left">
              <p className="text-xs text-sky-100">전화 상담</p>
              <p className="font-bold">1588-0000</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-white/20 rounded-xl px-5 py-3 text-sm">
            <Clock className="w-4 h-4" />
            <div className="text-left">
              <p className="text-xs text-sky-100">운영 시간</p>
              <p className="font-bold">평일 09:00 ~ 18:00</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-white/20 rounded-xl px-5 py-3 text-sm">
            <Mail className="w-4 h-4" />
            <div className="text-left">
              <p className="text-xs text-sky-100">이메일</p>
              <p className="font-bold">help@grmarket.kr</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-10">
        {/* 탭 */}
        <div className="flex bg-white rounded-xl border border-slate-200 p-1 mb-8">
          {([
            { key: 'faq', label: '자주 묻는 질문', icon: <ChevronDown className="w-4 h-4" /> },
            { key: 'inquiry', label: '1:1 문의', icon: <MessageSquare className="w-4 h-4" /> },
            { key: 'myInquiry', label: '내 문의내역', icon: <ClipboardList className="w-4 h-4" /> },
          ] as { key: 'faq' | 'inquiry' | 'myInquiry'; label: string; icon: React.ReactNode }[]).map(({ key, label, icon }) => (
            <button
              key={key}
              onClick={() => { setActiveTab(key); setSubmitted(false); setError(''); setOpenInquiry(null); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                activeTab === key ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        {/* FAQ */}
        {activeTab === 'faq' && (
          faqLoading ? (
            <div className="text-center py-16 text-slate-400 text-sm">불러오는 중...</div>
          ) : faqs.length === 0 ? (
            <div className="text-center py-16 text-slate-400 text-sm">등록된 FAQ가 없습니다.</div>
          ) : (
            <div className="space-y-6">
              {Object.entries(
                faqs.reduce((acc, faq) => {
                  if (!acc[faq.category]) acc[faq.category] = [];
                  acc[faq.category].push(faq);
                  return acc;
                }, {} as Record<string, FaqDto[]>)
              ).map(([category, items]) => (
                <div key={category}>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">
                    {category}
                  </h3>
                  <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    {items.map(item => {
                      const key = String(item.faqId);
                      const isOpen = openFaq === key;
                      return (
                        <div key={key} className="border-b border-slate-100 last:border-0">
                          <button
                            onClick={() => handleFaqToggle(key)}
                            className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-slate-50 transition-colors"
                          >
                            <span className="text-sm font-medium text-slate-700 pr-4">Q. {item.question}</span>
                            {isOpen
                              ? <ChevronUp className="w-4 h-4 text-sky-500 flex-shrink-0" />
                              : <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />}
                          </button>
                          {isOpen && (
                            <div className="px-5 pb-4 bg-sky-50 border-t border-sky-100">
                              <p className="text-sm text-slate-600 leading-relaxed pt-3">A. {item.answer}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {/* 1:1 문의 */}
        {activeTab === 'inquiry' && (
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            {submitted ? (
              <div className="text-center py-10">
                <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <MessageSquare className="w-7 h-7 text-emerald-500" />
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-1">문의가 접수되었습니다</h3>
                <p className="text-sm text-slate-500">답변이 완료되면 마이페이지 또는 '내 문의내역'에서 확인하실 수 있습니다.</p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-6 px-6 py-2.5 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700"
                >
                  추가 문의하기
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">문의 유형 *</label>
                  <select
                    value={form.type}
                    onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                    className={inputCls}
                    required
                  >
                    <option value="">유형을 선택하세요</option>
                    {INQUIRY_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">이름 *</label>
                    <input
                      type="text"
                      placeholder="이름을 입력하세요"
                      value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      className={inputCls}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">이메일 * <span className="text-slate-400 font-normal">(답변 수신)</span></label>
                    <input
                      type="email"
                      placeholder="example@email.com"
                      value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      className={inputCls}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">제목 *</label>
                  <input
                    type="text"
                    placeholder="문의 제목을 입력하세요"
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    className={inputCls}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">문의 내용 *</label>
                  <textarea
                    placeholder="문의 내용을 자세히 입력해주세요"
                    value={form.content}
                    onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                    rows={6}
                    className={inputCls + ' resize-none'}
                    required
                  />
                </div>

                {error && (
                  <p className="text-red-500 text-xs bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>
                )}

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="flex-1 py-3 border border-slate-300 text-slate-600 text-sm rounded-lg hover:bg-slate-50"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700 disabled:opacity-50"
                  >
                    {loading ? '접수 중...' : '문의 접수'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
        {/* 내 문의내역 */}
        {activeTab === 'myInquiry' && (
          <div>
            {!loginId ? (
              <div className="text-center py-16 text-slate-400">
                <p className="text-sm">로그인 후 이용하실 수 있습니다.</p>
                <button onClick={() => navigate('/login')} className="mt-4 px-5 py-2 bg-sky-600 text-white text-sm rounded-lg hover:bg-sky-700">로그인하기</button>
              </div>
            ) : myLoading ? (
              <div className="text-center py-16 text-slate-400 text-sm">불러오는 중...</div>
            ) : myError ? (
              <div className="text-center py-16 text-red-500 text-sm">{myError}</div>
            ) : myList.length === 0 ? (
              <div className="text-center py-16 text-slate-400 text-sm">접수한 문의가 없습니다.</div>
            ) : (
              <div className="space-y-3">
                {myList.map(inq => (
                  <div key={inq.inquiryId} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <button
                      onClick={() => setOpenInquiry(prev => prev === inq.inquiryId ? null : inq.inquiryId)}
                      className="w-full text-left px-5 py-4 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-xs text-slate-400 mr-2">{inq.type}</span>
                          <span className="text-sm font-semibold text-slate-800">{inq.title}</span>
                          <p className="text-xs text-slate-400 mt-0.5">{fmtDate(inq.createdAt)}</p>
                        </div>
                        <span className={`flex-shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full border ${STATUS_CLS[inq.status] ?? ''}`}>
                          {STATUS_LABEL[inq.status] ?? inq.status}
                        </span>
                      </div>
                    </button>
                    {openInquiry === inq.inquiryId && (
                      <div className="border-t border-slate-100 px-5 py-4 space-y-3">
                        <div className="bg-slate-50 rounded-lg px-4 py-3">
                          <p className="text-xs text-slate-400 mb-1">문의 내용</p>
                          <p className="text-sm text-slate-700 whitespace-pre-line">{inq.content}</p>
                        </div>
                        {inq.status === 'ANSWERED' && inq.answer ? (
                          <div className="bg-sky-50 border border-sky-100 rounded-lg px-4 py-3">
                            <p className="text-xs text-sky-500 mb-1">답변 · {inq.answeredAt ? fmtDate(inq.answeredAt) : ''}</p>
                            <p className="text-sm text-slate-700 whitespace-pre-line">{inq.answer}</p>
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 px-1">아직 답변이 등록되지 않았습니다.</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
