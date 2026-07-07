import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import Header from '@/components/Header';

interface ApproveResult {
  itemName: string;
  quantity: number;
  amount: { total: number };
  paymentMethodType: string;
  approvedAt: string;
}

export default function PaymentSuccessPage() {
  const [, navigate] = useLocation();
  const [result, setResult] = useState<ApproveResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const called = useRef(false);

  useEffect(() => {
    // 새로고침 시 sessionStorage 캐시 우선 사용
    const cached = sessionStorage.getItem('paymentResult');
    if (cached) {
      setResult(JSON.parse(cached));
      setLoading(false);
      return;
    }

    if (called.current) return;
    called.current = true;

    const params = new URLSearchParams(window.location.search);
    const pgToken = params.get('pg_token');
    if (!pgToken) { setError('결제 토큰이 없습니다.'); setLoading(false); return; }

    fetch(`/api/v1/user/payment/approve?pg_token=${encodeURIComponent(pgToken)}`)
      .then(res => res.json())
      .then(json => {
        if (!json.success) throw new Error(json.error?.message ?? '결제 승인 실패');
        const d = json.data;
        const approveResult: ApproveResult = {
          itemName: d.item_name,
          quantity: d.quantity,
          amount: { total: d.amount?.total },
          paymentMethodType: d.payment_method_type,
          approvedAt: d.approved_at,
        };
        sessionStorage.setItem('paymentResult', JSON.stringify(approveResult));
        setResult(approveResult);
        window.history.replaceState(null, '', '/payment/success');
      })
      .catch(e => setError(e.message ?? '결제 처리 중 오류가 발생했습니다.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="max-w-lg mx-auto px-4 py-16">
        {loading && (
          <div className="text-center text-slate-400 text-sm">결제 처리 중...</div>
        )}

        {error && (
          <div className="bg-white rounded-2xl border border-red-200 p-8 text-center">
            <div className="text-4xl mb-4">❌</div>
            <h1 className="text-xl font-bold text-red-600 mb-2">결제 처리 실패</h1>
            <p className="text-sm text-slate-500 mb-6">{error}</p>
            <button
              onClick={() => navigate('/cart')}
              className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl"
            >
              장바구니로 돌아가기
            </button>
          </div>
        )}

        {result && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-sm">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
              <svg className="w-8 h-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-slate-800 mb-1">결제 완료</h1>
            <p className="text-sm text-slate-400 mb-8">주문이 정상적으로 접수되었습니다.</p>

            <div className="bg-slate-50 rounded-xl p-5 text-left space-y-3 mb-8">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">상품</span>
                <span className="font-medium text-slate-800">{result.itemName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">수량</span>
                <span className="text-slate-700">{result.quantity}개</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">결제금액</span>
                <span className="font-bold text-sky-600">{result.amount?.total?.toLocaleString()}원</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">결제수단</span>
                <span className="text-slate-700">{result.paymentMethodType}</span>
              </div>
              {result.approvedAt && (
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">결제일시</span>
                  <span className="text-slate-700">{result.approvedAt.slice(0, 16).replace('T', ' ')}</span>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => { sessionStorage.removeItem('paymentResult'); navigate('/orders'); }}
                className="flex-1 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-xl"
              >
                주문 내역 보기
              </button>
              <button
                onClick={() => { sessionStorage.removeItem('paymentResult'); navigate('/'); }}
                className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl"
              >
                홈으로
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
