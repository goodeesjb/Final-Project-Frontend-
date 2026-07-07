import { useState, useEffect } from 'react';
import { fetchOrderHistory, fetchOrderDetail } from '@/api/userOrder';
import { requestRefund } from '@/api/refund';
import type { OrderHistoryDto, OrderDetailDto } from '@/types';
import { useLocation } from 'wouter';
import Header from '@/components/Header';
import { ReviewWriteModal } from '@/features/product/components/ReviewWriteModal';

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

interface OrderGroup {
  orderNo: string;
  paymentGroupNo: string;
  orderStatus: string;
  deliveryStatus: string | null;
  trackingNo: string | null;
  createdAt: string;
  totalAmount: number;
  totalQuantity: number;
  productSummary: string; // "상품명 외 N건"
  rows: OrderHistoryDto[];
}

function groupOrders(orders: OrderHistoryDto[]): OrderGroup[] {
  const map = new Map<string, OrderGroup>();
  for (const row of orders) {
    const existing = map.get(row.orderNo);
    if (existing) {
      existing.rows.push(row);
      existing.totalAmount += row.orderAmount ?? 0;
      existing.totalQuantity += row.quantity ?? 0;
    } else {
      map.set(row.orderNo, {
        orderNo: row.orderNo,
        paymentGroupNo: row.paymentGroupNo,
        orderStatus: row.orderStatus,
        deliveryStatus: row.deliveryStatus,
        trackingNo: row.trackingNo,
        createdAt: row.createdAt,
        totalAmount: row.orderAmount ?? 0,
        totalQuantity: row.quantity ?? 0,
        productSummary: '',
        rows: [row],
      });
    }
  }
  for (const g of map.values()) {
    const names = g.rows.map(r => r.productName);
    g.productSummary = names.length > 1 ? `${names[0]} 외 ${names.length - 1}건` : names[0];
  }
  return Array.from(map.values());
}

export default function OrderHistoryPage() {
  const [loginId] = useState<string>(() => {
    try { return JSON.parse(localStorage.getItem('grmarket_user') ?? '{}').loginId ?? ''; }
    catch { return ''; }
  });
  const [groups, setGroups] = useState<OrderGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [detailTarget, setDetailTarget] = useState<string | null>(null);
  const [details, setDetails] = useState<OrderDetailDto[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [refundModal, setRefundModal] = useState<OrderGroup | null>(null);
  const [reviewTarget, setReviewTarget] = useState<OrderDetailDto | null>(null);
  const [reviewedSeqs, setReviewedSeqs] = useState<Set<number>>(new Set());
  const [refundReason, setRefundReason] = useState('');
  const [, navigate] = useLocation();

  async function load() {
    setLoading(true); setError('');
    try {
      const orders = await fetchOrderHistory(loginId);
      setGroups(groupOrders(orders));
    } catch (e) {
      setError(e instanceof Error ? e.message : '조회 실패');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!loginId) { navigate('/login'); return; }
    load();
  }, [loginId]);

  async function handleDetailOpen(paymentGroupNo: string) {
    if (detailTarget === paymentGroupNo) { setDetailTarget(null); return; }
    setDetailTarget(paymentGroupNo);
    setDetailLoading(true);
    try {
      setDetails(await fetchOrderDetail(paymentGroupNo));
    } catch {
      setDetails([]);
    } finally {
      setDetailLoading(false);
    }
  }

  function getRefundType(g: OrderGroup): 'CANCEL' | 'SHIPPING_REFUND' | 'REFUND' {
    if (g.deliveryStatus === 'SHIPPED') return 'SHIPPING_REFUND';
    if (g.deliveryStatus === 'DELIVERED') return 'REFUND';
    return 'CANCEL';
  }

  async function handleRefundSubmit() {
    if (!refundModal) return;
    if (!refundReason.trim()) { alert('사유를 입력해주세요.'); return; }
    const refundType = getRefundType(refundModal);
    try {
      await requestRefund({
        orderNo: refundModal.orderNo,
        paymentId: 0,
        refundType,
        refundAmount: refundModal.totalAmount,
        reason: refundReason,
      });
      alert(refundType === 'CANCEL' ? '결제가 취소되었습니다.' : '환불 신청이 접수되었습니다. 관리자 승인 후 처리됩니다.');
      setRefundModal(null);
      setRefundReason('');
      await load();
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '요청 실패');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/')} className="text-slate-400 hover:text-slate-600 text-sm">← 홈으로</button>
        <h1 className="text-xl font-bold text-slate-800">주문 내역</h1>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {error && <p className="text-red-500 text-sm mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</p>}
        {loading && <p className="text-slate-400 text-sm">조회 중...</p>}

        {!loading && groups.length === 0 && !error && (
          <p className="text-slate-400 text-sm text-center py-12">주문 내역이 없습니다.</p>
        )}

        <div className="space-y-4">
          {groups.map(group => (
            <div key={group.orderNo} className="bg-white rounded-xl border border-slate-200 p-5">
              {/* 주문 헤더 */}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-mono text-xs text-slate-400">{group.orderNo}</p>
                  <p className="font-semibold text-slate-800 mt-1">{group.productSummary}</p>
                  <p className="text-sm text-slate-500">
                    총 {group.totalQuantity}개 · {group.totalAmount.toLocaleString()}원
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">
                    {group.createdAt ? new Date(group.createdAt).toLocaleDateString() : '-'}
                  </p>
                  {group.deliveryStatus && (
                    <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${DELIVERY_STATUS_COLORS[group.deliveryStatus] ?? 'bg-slate-100 text-slate-500'}`}>
                      {DELIVERY_STATUS_LABELS[group.deliveryStatus] ?? group.deliveryStatus}
                    </span>
                  )}
                </div>
              </div>

              {group.trackingNo && (
                <p className="text-xs text-slate-500 mb-3">운송장: <span className="font-mono">{group.trackingNo}</span></p>
              )}

              {/* 버튼 영역 */}
              <div className="flex gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => handleDetailOpen(group.paymentGroupNo)}
                  className="text-xs px-3 py-1.5 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50"
                >
                  {detailTarget === group.paymentGroupNo ? '상세 닫기' : '주문 상세'}
                </button>
                {group.orderStatus === 'PAID' && group.deliveryStatus === 'READY' && (
                  <button
                    onClick={() => setRefundModal(group)}
                    className="text-xs px-3 py-1.5 border border-red-300 text-red-600 rounded-lg hover:bg-red-50"
                  >
                    결제취소 신청
                  </button>
                )}
                {group.orderStatus === 'PAID' && group.deliveryStatus === 'SHIPPED' && (
                  <button
                    onClick={() => setRefundModal(group)}
                    className="text-xs px-3 py-1.5 border border-orange-300 text-orange-600 rounded-lg hover:bg-orange-50"
                  >
                    배송중 환불 신청
                  </button>
                )}
                {group.orderStatus === 'PAID' && group.deliveryStatus === 'DELIVERED' && (
                  <button
                    onClick={() => setRefundModal(group)}
                    className="text-xs px-3 py-1.5 border border-orange-300 text-orange-600 rounded-lg hover:bg-orange-50"
                  >
                    반품 신청
                  </button>
                )}
                {group.orderStatus === 'CANCELLED' && (
                  <span className="text-xs px-3 py-1.5 bg-slate-100 text-slate-400 rounded-lg">취소완료</span>
                )}
                {group.orderStatus === 'REFUNDED' && (
                  <span className="text-xs px-3 py-1.5 bg-green-100 text-green-600 rounded-lg">환불완료</span>
                )}
              </div>

              {/* 주문 상세 */}
              {detailTarget === group.paymentGroupNo && (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <p className="text-xs font-semibold text-slate-500 mb-3">주문 상세</p>
                  {detailLoading ? (
                    <p className="text-xs text-slate-400">로딩 중...</p>
                  ) : details.length > 0 ? (
                    <>
                      <table className="w-full text-xs mb-3">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-100">
                            <th className="text-left pb-2 font-medium">상품명</th>
                            <th className="text-left pb-2 font-medium">옵션</th>
                            <th className="text-right pb-2 font-medium">단가</th>
                            <th className="text-right pb-2 font-medium">수량</th>
                            <th className="text-right pb-2 font-medium">소계</th>
                            <th className="text-right pb-2 font-medium">리뷰</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {details.map((d, i) => (
                            <tr key={i}>
                              <td className="py-1.5 text-slate-700">
                                <button
                                  onClick={() => navigate(`/product?id=${d.productId}`)}
                                  className="hover:text-sky-600 hover:underline text-left"
                                >
                                  {d.productName}
                                </button>
                              </td>
                              <td className="py-1.5 text-slate-500">{d.optionName ?? '-'}</td>
                              <td className="py-1.5 text-right text-slate-600">{d.price?.toLocaleString()}원</td>
                              <td className="py-1.5 text-right text-slate-600">{d.quantity}개</td>
                              <td className="py-1.5 text-right font-medium text-slate-800">{d.subtotal?.toLocaleString()}원</td>
                              <td className="py-1.5 text-right">
                                {group.orderStatus === 'PAID' && (
                                  (d.hasReview || reviewedSeqs.has(d.orderSeq)) ? (
                                    <button
                                      onClick={() => navigate(`/product?id=${d.productId}`)}
                                      className="text-xs px-2 py-1 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50"
                                    >
                                      리뷰 보러가기
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => setReviewTarget(d)}
                                      className="text-xs px-2 py-1 border border-indigo-300 text-indigo-600 rounded-lg hover:bg-indigo-50"
                                    >
                                      리뷰 작성
                                    </button>
                                  )
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="text-xs text-slate-500 space-y-1 pt-2 border-t border-slate-100">
                        <div className="flex justify-between">
                          <span>결제일</span>
                          <span>{group.createdAt ? new Date(group.createdAt).toLocaleString() : '-'}</span>
                        </div>
                        {(group.orderStatus === 'CANCELLED' || group.orderStatus === 'REFUNDED') && (
                          <div className="flex justify-between">
                            <span>{group.orderStatus === 'CANCELLED' ? '취소' : '환불'} 처리</span>
                            <span className={group.orderStatus === 'CANCELLED' ? 'text-slate-500' : 'text-green-600'}>
                              {group.orderStatus === 'CANCELLED' ? '취소완료' : '환불완료'}
                            </span>
                          </div>
                        )}
                      </div>
                    </>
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
            <h3 className="text-lg font-bold text-slate-800 mb-4">
              {getRefundType(refundModal) === 'CANCEL' ? '결제취소 신청' : getRefundType(refundModal) === 'SHIPPING_REFUND' ? '배송중 환불 신청' : '반품 신청'}
            </h3>
            <div className="bg-slate-50 rounded-lg p-4 mb-4 text-sm text-slate-600 space-y-1">
              <p><span className="font-medium">주문번호:</span> {refundModal.orderNo}</p>
              <p><span className="font-medium">상품:</span> {refundModal.productSummary}</p>
              <p><span className="font-medium">금액:</span> {refundModal.totalAmount.toLocaleString()}원</p>
              <p><span className="font-medium">구분:</span> {
                getRefundType(refundModal) === 'CANCEL' ? '결제취소 (즉시 자동처리)' :
                getRefundType(refundModal) === 'SHIPPING_REFUND' ? '배송중 환불 (관리자 검토 후 처리)' :
                '반품 (관리자 검토 후 처리)'
              }</p>
            </div>
            <textarea
              placeholder="사유를 입력해주세요."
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
                {getRefundType(refundModal) === 'CANCEL' ? '결제취소 신청' : getRefundType(refundModal) === 'SHIPPING_REFUND' ? '배송중 환불 신청' : '반품 신청'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 리뷰 작성 모달 */}
      <ReviewWriteModal
        isOpen={!!reviewTarget}
        productId={reviewTarget?.productId ?? 0}
        productName={reviewTarget?.productName ?? ''}
        orderSeq={reviewTarget?.orderSeq}
        onClose={() => setReviewTarget(null)}
        onSubmitSuccess={() => {
          if (reviewTarget) {
            setReviewedSeqs(prev => new Set(prev).add(reviewTarget.orderSeq));
          }
          setReviewTarget(null);
        }}
      />
    </div>
  );
}
