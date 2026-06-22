import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { paymentReady } from '@/api/payment';
import type { CartItem } from '@/types';

interface DeliveryForm {
  memberId: string;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
}

export default function PaymentPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [delivery, setDelivery] = useState<DeliveryForm | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [, navigate] = useLocation();

  useEffect(() => {
    const rawItems = sessionStorage.getItem('order_items');
    const rawDelivery = sessionStorage.getItem('order_delivery');
    if (!rawItems || !rawDelivery) return;
    try {
      const parsedItems: CartItem[] = JSON.parse(rawItems);
      const parsedDelivery: DeliveryForm = JSON.parse(rawDelivery);
      setItems(parsedItems);
      setDelivery(parsedDelivery);
    } catch { /* 파싱 실패 시 빈 상태 유지 */ }
  }, []);

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  async function handleKakaoPay() {
    if (!delivery || items.length === 0) return;
    setError('');
    setLoading(true);
    try {
      const firstItem = items[0];
      const totalQty = items.reduce((s, i) => s + i.quantity, 0);
      const orderNo = `ORD-${Date.now()}`;
      const itemName = items.length > 1
        ? `${firstItem.productName} 외 ${items.length - 1}건`
        : firstItem.productName;

      const res = await paymentReady({
        orderNo,
        memberId: Number(delivery.memberId),
        itemName,
        quantity: totalQty,
        totalAmount: total,
        productId: firstItem.productId,
        receiverName: delivery.receiverName,
        receiverPhone: delivery.receiverPhone,
        deliveryAddress: delivery.deliveryAddress,
      });

      sessionStorage.removeItem('order_items');
      sessionStorage.removeItem('order_delivery');
      window.location.href = res.next_redirect_pc_url;
    } catch (e: any) {
      setError(e.message ?? '결제 요청에 실패했습니다.');
      setLoading(false);
    }
  }

  if (items.length === 0 || !delivery) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-center space-y-3">
        <p className="text-slate-500 text-sm">주문 정보가 없습니다.</p>
        <button onClick={() => navigate('/cart')} className="px-4 py-2 bg-sky-600 text-white text-sm rounded-lg hover:bg-sky-700">
          장바구니로 이동
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/order')} className="text-slate-400 hover:text-slate-600 text-sm">← 주문정보로</button>
        <h1 className="text-xl font-bold text-slate-800">결제</h1>
        <div className="ml-auto flex items-center gap-2 text-xs text-slate-400">
          <span>1 주문정보</span>
          <span>›</span>
          <span className="font-bold text-sky-600">2 결제</span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-5">
        {/* 주문 요약 */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">주문 상품</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {items.map(item => (
              <div key={item.productId} className="flex items-center gap-3 px-5 py-3">
                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-lg flex-shrink-0">🛍</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800 truncate">{item.productName}</p>
                  <p className="text-xs text-slate-400">{item.price.toLocaleString()}원 × {item.quantity}</p>
                </div>
                <p className="text-sm font-bold text-slate-700">{(item.price * item.quantity).toLocaleString()}원</p>
              </div>
            ))}
          </div>
          <div className="px-5 py-4 flex justify-between items-center border-t border-slate-200 bg-slate-50">
            <span className="font-bold text-slate-700">총 결제금액</span>
            <span className="text-lg font-extrabold text-sky-600">{total.toLocaleString()}원</span>
          </div>
        </section>

        {/* 배송지 요약 */}
        <section className="bg-white rounded-xl border border-slate-200 px-5 py-4 space-y-2">
          <h2 className="font-bold text-slate-800 mb-3">배송 정보</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
            <span className="text-slate-400">수령인</span><span className="text-slate-700 font-medium">{delivery.receiverName}</span>
            <span className="text-slate-400">전화번호</span><span className="text-slate-700">{delivery.receiverPhone}</span>
            <span className="text-slate-400">배송지</span><span className="text-slate-700">{delivery.deliveryAddress}</span>
          </div>
        </section>

        {/* 결제 수단 */}
        <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-bold text-slate-800">결제 수단</h2>
          </div>
          <div className="px-5 py-4">
            <label className="flex items-center gap-3 p-3 border-2 border-yellow-400 rounded-xl bg-yellow-50 cursor-pointer">
              <input type="radio" defaultChecked readOnly className="accent-yellow-500" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-yellow-400 rounded-lg flex items-center justify-center text-base font-black text-slate-900">K</div>
                <span className="font-bold text-slate-800 text-sm">카카오페이</span>
              </div>
              <span className="ml-auto text-xs text-slate-400">간편결제</span>
            </label>
          </div>
        </section>

        {/* 결제하기 버튼 */}
        <button
          onClick={() => setModalOpen(true)}
          className="w-full py-4 bg-yellow-400 hover:bg-yellow-500 text-slate-900 font-extrabold rounded-xl transition-colors text-base shadow-sm"
        >
          💛 {total.toLocaleString()}원 결제하기
        </button>
      </main>

      {/* 카카오페이 결제 모달 */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            {/* 모달 헤더 */}
            <div className="bg-yellow-400 px-6 py-5 text-center">
              <div className="w-14 h-14 bg-slate-900 rounded-2xl flex items-center justify-center mx-auto mb-2">
                <span className="text-yellow-400 text-2xl font-black">K</span>
              </div>
              <p className="font-extrabold text-slate-900 text-lg">카카오페이</p>
              <p className="text-slate-700 text-sm mt-0.5">간편하고 안전한 결제</p>
            </div>

            {/* 모달 바디 */}
            <div className="px-6 py-5 space-y-4">
              <div className="bg-slate-50 rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">상품</span>
                  <span className="text-slate-700 font-medium truncate max-w-[160px] text-right">
                    {items.length > 1 ? `${items[0].productName} 외 ${items.length - 1}건` : items[0].productName}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">수령인</span>
                  <span className="text-slate-700 font-medium">{delivery.receiverName}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <span className="font-bold text-slate-800">결제금액</span>
                  <span className="font-extrabold text-sky-600 text-lg">{total.toLocaleString()}원</span>
                </div>
              </div>

              {error && (
                <p className="text-red-500 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2 text-center">{error}</p>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => { setModalOpen(false); setError(''); }}
                  disabled={loading}
                  className="flex-1 py-3 border border-slate-300 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  취소
                </button>
                <button
                  onClick={handleKakaoPay}
                  disabled={loading}
                  className="flex-1 py-3 bg-yellow-400 hover:bg-yellow-500 text-slate-900 rounded-xl text-sm font-extrabold disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                      </svg>
                      처리 중...
                    </>
                  ) : '결제 진행하기'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
