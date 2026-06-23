import { useState } from 'react';
import { fetchOrderHistory, fetchOrderDetail } from '@/api/userOrder';
import { requestRefund } from '@/api/refund';
import type { OrderHistoryDto, OrderDetailDto } from '@/types';
import { useLocation } from 'wouter';

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: '결제 대기',
  PAID: '결제 완료',
  CANCELLED: '취소됨',
};

const DELIVERY_STATUS_LABELS: Record<string, string> = {
  READY: '배송 준비',
  SHIPPED: '배송 중',
  DELIVERED: '배송 완료',
};

const DELIVERY_STATUS_COLORS: Record<string, string> = {
  READY: 'bg-yellow-100 text-yellow-700',
  SHIPPED: 'bg-blue-100 text-blue-700',
  DELIVERED: 'bg-green-100 text-green-700',
};

export default function OrderHistoryPage() {
  const [memberId, setMemberId] = useState('');
  const [orders, setOrders] = useState<OrderHistoryDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detailTarget, setDetailTarget] = useState<string | null>(null);
  const [details, setDetails] = useState<OrderDetailDto[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [refundModal, setRefundModal] = useState<OrderHistoryDto | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [, navigate] = useLocation();

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!memberId.trim()) return;
    setLoading(true); setError(''); setOrders([]);
    try {
      setOrders(await fetchOrderHistory(Number(memberId)));
    } catch (e: any) {
      setError(e.message ?? '조회 실패');
    } finally {
      setLoading(false);
    }
  }

  async function handleDetailOpen(orderNo: string) {
    setDetailTarget(orderNo);
    setDetailLoading(true);
    try {
      setDetails(await fetchOrderDetail(orderNo));
    } catch {
      setDetails([]);
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleRefundSubmit() {
    if (!refundModal) return;
    if (!refundReason.trim()) { alert('환불 사유를 입력해주세요.'); return; }
    try {
      await requestRefund({
        orderNo: refundModal.orderNo,
        paymentId: 0,
        refundType: refundModal.deliveryStatus === 'DELIVERED' ? 'REFUND' : 'CANCEL',
        refundAmount: refundModal.orderAmount,
        reason: refundReason,
      });
      alert('환불 요청이 완료되었습니다.');
      setRefundModal(null);
      setRefundReason('');
    } catch (e: any) {
      alert(e.message ?? '환불 요청 실패');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/')} className="text-slate-400 hover:text-slate-600 text-sm">← 홈으로</button>
        <h1 className="text-xl font-bold text-slate-800">주문 내역</h1>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <form onSubmit={handleSearch} className="bg-white rounded-xl border border-slate-200 p-5 mb-6 flex gap-3">
          <input
            type="number"
            placeholder="회원 ID 입력"
            value={memberId}
            onChange={e => setMemberId(e.target.value)}
            className="flex-1 border border-slate-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
          <button
            type="submit"
            className="px-5 py-2 bg-sky-600 text-white text-sm font-medium rounded-lg hover:bg-sky-700"
          >
            조회
          </button>
        </form>

        {error && <p className="text-red-500 text-sm mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</p>}
        {loading && <p className="text-slate-400 text-sm">조회 중...</p>}

        {!loading && orders.length === 0 && memberId && (
          <p className="text-slate-400 text-sm text-center py-12">주문 내역이 없습니다.</p>
        )}

        <div className="space-y-4">
          {orders.map(order => (
            <div key={order.orderNo} className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-mono text-xs text-slate-400">{order.orderNo}</p>
                  <p className="font-semibold text-slate-800 mt-1">{order.productName}</p>
                  <p className="text-sm text-slate-500">
                    {order.quantity}개 · {order.orderAmount?.toLocaleString()}원
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-'}
                  </p>
                  {order.deliveryStatus && (
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${DELIVERY_STATUS_COLORS[order.deliveryStatus] ?? 'bg-slate-100 text-slate-500'}`}>
                      {DELIVERY_STATUS_LABELS[order.deliveryStatus] ?? order.deliveryStatus}
                    </span>
                  )}
                </div>
              </div>

              {order.trackingNo && (
                <p className="text-xs text-slate-500 mb-3">운송장: <span className="font-mono">{order.trackingNo}</span></p>
              )}

              <div className="flex gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => detailTarget === order.orderNo ? setDetailTarget(null) : handleDetailOpen(order.orderNo)}
                  className="text-xs px-3 py-1.5 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50"
                >
                  {detailTarget === order.orderNo ? '상세 닫기' : '주문 상세'}
                </button>
                {order.orderStatus !== 'CANCELLED' && (
                  <button
                    onClick={() => setRefundModal(order)}
                    className="text-xs px-3 py-1.5 border border-red-300 text-red-600 rounded-lg hover:bg-red-50"
                  >
                    취소/환불 요청
                  </button>
                )}
              </div>

              {detailTarget === order.orderNo && (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  {detailLoading ? (
                    <p className="text-xs text-slate-400">로딩 중...</p>
                  ) : details.length > 0 ? (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="text-slate-400">
                          <th className="text-left pb-2 font-medium">상품명</th>
                          <th className="text-right pb-2 font-medium">단가</th>
                          <th className="text-right pb-2 font-medium">수량</th>
                          <th className="text-right pb-2 font-medium">소계</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {details.map((d, i) => (
                          <tr key={i}>
                            <td className="py-1.5 text-slate-700">{d.productName}</td>
                            <td className="py-1.5 text-right text-slate-600">{d.price?.toLocaleString()}원</td>
                            <td className="py-1.5 text-right text-slate-600">{d.quantity}</td>
                            <td className="py-1.5 text-right font-medium text-slate-800">{d.subtotal?.toLocaleString()}원</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="text-xs text-slate-400">상세 정보가 없습니다.</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>

      {/* 환불 모달 */}
      {refundModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-4">취소/환불 요청</h3>
            <div className="bg-slate-50 rounded-lg p-4 mb-4 text-sm text-slate-600">
              <p><span className="font-medium">주문번호:</span> {refundModal.orderNo}</p>
              <p><span className="font-medium">상품명:</span> {refundModal.productName}</p>
              <p><span className="font-medium">환불금액:</span> {refundModal.orderAmount?.toLocaleString()}원</p>
              <p><span className="font-medium">구분:</span> {refundModal.deliveryStatus === 'DELIVERED' ? '반품 (배송 후)' : '취소 (배송 전)'}</p>
            </div>
            <textarea
              placeholder="환불 사유를 입력해주세요."
              value={refundReason}
              onChange={e => setRefundReason(e.target.value)}
              rows={3}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => { setRefundModal(null); setRefundReason(''); }}
                className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50"
              >
                취소
              </button>
              <button
                onClick={handleRefundSubmit}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700"
              >
                환불 요청
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
