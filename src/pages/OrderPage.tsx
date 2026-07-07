import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import type { CartItem } from '@/types';
import Header from '@/components/Header';
import { getMyInfo } from '@/api/user';
// import { fetchAddresses } from '@/api/address';

interface DeliveryForm {
  memberId: string;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
}

export default function OrderPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loginId, setLoginId] = useState('');
  const [form, setForm] = useState<DeliveryForm>({
    memberId: '', receiverName: '', receiverPhone: '', deliveryAddress: '',
  });
  const [, navigate] = useLocation();

  useEffect(() => {
    async function init() {
      const raw = sessionStorage.getItem('order_items');
      if (!raw) { navigate('/cart'); return; }
      try {
        const parsed: CartItem[] = JSON.parse(raw);
        if (parsed.length === 0) { navigate('/cart'); return; }
        setItems(parsed);
      } catch { navigate('/cart'); return; }

      // localStorage 기본값
      const stored = localStorage.getItem('grmarket_user');
      if (stored) {
        try {
          const u = JSON.parse(stored);
          setLoginId(u.loginId ?? '');
          setForm(f => ({
            ...f,
            memberId: String(u.userId ?? ''),
            receiverName: u.userName ?? u.name ?? '',
          }));
        } catch { /* ignore */ }
      }

      // DB에서 전화번호 + 기본 배송지 조회
      try {
        const [info, addresses] = await Promise.allSettled([
          getMyInfo(),
          // fetchAddresses(),
          Promise.resolve([] as any[]),
        ]);

        if (info.status === 'fulfilled' && info.value) {
          setForm(f => ({
            ...f,
            receiverName: f.receiverName || info.value!.name,
            receiverPhone: info.value!.phone ?? '',
          }));
        }

        if (addresses.status === 'fulfilled' && addresses.value.length > 0) {
          const defaultAddr = addresses.value.find(a => a.isDefault) ?? addresses.value[0];
          setForm(f => ({
            ...f,
            deliveryAddress: f.deliveryAddress || defaultAddr.address,
          }));
        }
      } catch { /* 미로그인 등 무시 */ }
    }
    init();
  }, [navigate]);

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  function handleNext(e: React.FormEvent) {
    e.preventDefault();
    sessionStorage.setItem('order_delivery', JSON.stringify(form));
    navigate('/payment');
  }

  if (items.length === 0) return null;

  const readonlyCls = 'w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm bg-slate-50 text-slate-500 cursor-not-allowed';
  const inputCls = 'w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400';

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/cart')} className="text-slate-400 hover:text-slate-600 text-sm">← 장바구니로</button>
        <h1 className="text-xl font-bold text-slate-800">주문서</h1>
        <div className="ml-auto flex items-center gap-2 text-xs text-slate-400">
          <span className="font-bold text-sky-600">1 주문정보</span>
          <span>›</span>
          <span>2 결제</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* 주문 상품 */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">주문 상품 ({items.length}개)</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map(item => (
              <div key={item.productId} className="flex items-center gap-4 px-5 py-4">
                <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-xl flex-shrink-0">🛍</div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-800 truncate text-sm">{item.productName}</p>
                  <p className="text-slate-400 text-xs mt-0.5">{item.price.toLocaleString()}원 × {item.quantity}</p>
                </div>
                <p className="font-bold text-slate-700 text-sm">{(item.price * item.quantity).toLocaleString()}원</p>
              </div>
            ))}
          </div>
          <div className="px-5 py-3 bg-slate-50 flex justify-between items-center border-t border-slate-100">
            <span className="text-slate-500 text-sm">배송비</span>
            <span className="text-sky-600 font-medium text-sm">무료</span>
          </div>
          <div className="px-5 py-4 flex justify-between items-center border-t border-slate-200">
            <span className="font-bold text-slate-800">총 결제금액</span>
            <span className="text-xl font-extrabold text-sky-600">{total.toLocaleString()}원</span>
          </div>
        </section>

        {/* 배송 정보 */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">배송 정보</h2>
          </div>
          <form onSubmit={handleNext} className="px-5 py-5 space-y-4">

            {/* 아이디 — 수정불가 */}
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">아이디</label>
              <input type="text" value={loginId} readOnly className={readonlyCls} />
            </div>

            {/* 이름 — 수정불가 */}
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">이름</label>
              <input type="text" value={form.receiverName} readOnly className={readonlyCls} />
            </div>

            {/* 전화번호 — 수정가능 */}
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">전화번호</label>
              <input
                type="tel"
                placeholder="010-0000-0000"
                value={form.receiverPhone}
                onChange={e => setForm(f => ({ ...f, receiverPhone: e.target.value }))}
                className={inputCls}
                required
              />
            </div>

            {/* 배송지 주소 — 수정가능 */}
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">배송지 주소</label>
              <input
                type="text"
                placeholder="배송지 주소를 입력하세요"
                value={form.deliveryAddress}
                onChange={e => setForm(f => ({ ...f, deliveryAddress: e.target.value }))}
                className={inputCls}
                required
              />
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition-colors text-sm"
            >
              다음 — 결제하기 →
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}