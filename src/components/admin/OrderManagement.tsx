import { useEffect, useState } from 'react';
import { fetchOrderList, fetchOrderReceipt, updateOrderStatus } from '@/api/order';
import { requestRefund, fetchRefundList } from '@/api/refund';
import type { OrderListDto, OrderReceiptDto } from '@/types';

const ORDER_STATUS_COLOR: Record<string, string> = {
  PAID: 'bg-green-100 text-green-700',
  ORDER_COMPLETE: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-red-100 text-red-600',
  REFUNDED: 'bg-purple-100 text-purple-700',
};

const ORDER_STATUS_LABEL: Record<string, string> = {
  PAID: '결제완료',
  ORDER_COMPLETE: '주문완료',
  CANCELLED: '취소됨',
  REFUNDED: '환불완료',
};

const NEXT_ORDER_STATUSES: Record<string, string[]> = {};

const DELIVERY_STATUS_LABEL: Record<string, string> = {
  READY: '배송 준비',
  SHIPPED: '배송 중',
  DELIVERED: '배송 완료',
};

const DELIVERY_STATUS_COLOR: Record<string, string> = {
  READY: 'bg-yellow-100 text-yellow-700',
  SHIPPED: 'bg-blue-100 text-blue-700',
  DELIVERED: 'bg-green-100 text-green-700',
};

interface RefundModal {
  orderNo: string;
  totalAmount: number;
}

export default function OrderManagement() {
  const [orders, setOrders] = useState<OrderListDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [memberName, setMemberName] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [working, setWorking] = useState<string | null>(null);
  const [refundedOrders, setRefundedOrders] = useState<Set<string>>(new Set());

  // 환불 요청 모달
  const [refundModal, setRefundModal] = useState<RefundModal | null>(null);
  const [refundType, setRefundType] = useState<'CANCEL' | 'SHIPPING_REFUND' | 'REFUND'>('CANCEL');
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundLoading, setRefundLoading] = useState(false);

  // 영수증 조회
  const [receiptGroupNo, setReceiptGroupNo] = useState('');
  const [receiptInput, setReceiptInput] = useState('');
  const [receipt, setReceipt] = useState<OrderReceiptDto[]>([]);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [receiptError, setReceiptError] = useState('');

  async function load() {
    setLoading(true); setError('');
    try {
      const params: Record<string, string> = {};
      if (memberName) params.memberName = memberName;
      if (orderStatus) params.orderStatus = orderStatus;
      const [orderResult, refundResult] = await Promise.allSettled([
        fetchOrderList(params),
        fetchRefundList({}),
      ]);
      if (orderResult.status === 'rejected') {
        throw new Error(orderResult.reason?.message ?? '주문 조회 실패');
      }
      setOrders(orderResult.value);
      // REQUESTED/PROCESSING 상태만 추적 — REJECTED/COMPLETED는 재요청 허용
      if (refundResult.status === 'fulfilled') {
        setRefundedOrders(new Set(
          refundResult.value
            .filter(r => r.refundId != null &&
              (r.refundStatus === 'REQUESTED' || r.refundStatus === 'PROCESSING'))
            .map(r => r.orderNo)
        ));
      } else {
        setRefundedOrders(new Set());
      }
    } catch (e: any) { setError(e.message ?? '조회 실패'); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => { load(); }, [orderStatus]);

  async function searchReceiptByGroupNo(groupNo: string) {
    setReceiptInput(groupNo);
    setReceiptGroupNo(groupNo);
    setReceiptLoading(true); setReceiptError('');
    try { setReceipt(await fetchOrderReceipt(groupNo)); }
    catch (e: any) { setReceiptError(e.message ?? '조회 실패'); setReceipt([]); }
    finally { setReceiptLoading(false); }
  }

  async function searchReceipt() {
    const groupNo = receiptInput.trim();
    if (!groupNo) return;
    await searchReceiptByGroupNo(groupNo);
  }

  async function handleStatusChange(orderNo: string, newStatus: string) {
    if (!window.confirm(`주문 상태를 "${ORDER_STATUS_LABEL[newStatus]}"으로 변경하시겠습니까?`)) return;
    setWorking(orderNo);
    try {
      await updateOrderStatus(orderNo, newStatus);
      await load();
    } catch (e: any) {
      alert(e.message ?? '상태 변경 실패');
    } finally {
      setWorking(null);
    }
  }

  function openRefundModal(o: OrderListDto) {
    setRefundModal({ orderNo: o.orderNo, totalAmount: o.totalAmount });
    setRefundType('CANCEL');
    setRefundAmount(String(o.totalAmount));
    setRefundReason('');
  }

  async function handleRefundSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!refundModal) return;
    if (!refundReason.trim()) { alert('환불 사유를 입력해주세요.'); return; }
    if (!window.confirm(`"${refundModal.orderNo}" 주문에 환불 요청을 접수하시겠습니까?`)) return;

    setRefundLoading(true);
    try {
      await requestRefund({
        orderNo: refundModal.orderNo,
        paymentId: 0,
        refundType,
        refundAmount: Number(refundAmount),
        reason: refundReason.trim(),
      });
      alert('환불 요청이 접수되었습니다. 환불 관리 탭에서 처리해주세요.');
      setRefundModal(null);
      await load();
    } catch (e: any) {
      alert(e.message ?? '환불 요청 실패');
    } finally {
      setRefundLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* 주문 현황 */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800">주문 현황</h2>
          <button onClick={load} className="text-sm text-slate-500 hover:text-slate-700 border border-slate-300 px-3 py-1.5 rounded-lg">새로고침</button>
        </div>

        <div className="mb-4 flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-slate-500 mb-1">고객명</label>
            <input
              className="border border-slate-300 rounded px-2 py-1.5 text-sm"
              value={memberName}
              onChange={e => setMemberName(e.target.value)}
              placeholder="고객명 검색"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">주문 상태</label>
            <select
              className="border border-slate-300 rounded px-2 py-1.5 text-sm"
              value={orderStatus}
              onChange={e => setOrderStatus(e.target.value)}
            >
              <option value="">전체</option>
              <option value="PAID">결제완료</option>
              <option value="CANCELLED">취소됨</option>
              <option value="REFUNDED">환불완료</option>
            </select>
          </div>
          <button onClick={load} className="px-4 py-2 bg-sky-600 text-white text-sm rounded-lg hover:bg-sky-700">검색</button>
        </div>

        {loading && <p className="text-slate-400 text-sm">로딩 중...</p>}
        {error && <p className="text-red-500 text-sm">{error}</p>}

        <div className="overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="py-2 px-3 font-medium">주문번호</th>
                <th className="py-2 px-3 font-medium">고객명</th>
                <th className="py-2 px-3 font-medium">상품명</th>
                <th className="py-2 px-3 font-medium">수량</th>
                <th className="py-2 px-3 font-medium">금액</th>
                <th className="py-2 px-3 font-medium">배송상태</th>
                <th className="py-2 px-3 font-medium">주문상태</th>
                <th className="py-2 px-3 font-medium">주문일</th>
                <th className="py-2 px-3 font-medium">영수증</th>
                <th className="py-2 px-3 font-medium">환불</th>
              </tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.orderNo} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-2 px-3 text-slate-600 font-mono text-xs">{o.orderNo}</td>
                  <td className="py-2 px-3 font-medium">{o.memberName}</td>
                  <td className="py-2 px-3 text-slate-600">{o.productName}</td>
                  <td className="py-2 px-3 text-slate-600 text-center">{o.quantity}</td>
                  <td className="py-2 px-3 text-slate-700">{o.totalAmount?.toLocaleString()}원</td>
                  <td className="py-2 px-3 text-slate-500 text-xs">
                    {o.deliveryStatus ? (
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${DELIVERY_STATUS_COLOR[o.deliveryStatus] ?? 'bg-slate-100 text-slate-500'}`}>
                        {DELIVERY_STATUS_LABEL[o.deliveryStatus] ?? o.deliveryStatus}
                      </span>
                    ) : '-'}
                  </td>
                  <td className="py-2 px-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${ORDER_STATUS_COLOR[o.orderStatus] ?? 'bg-slate-100 text-slate-500'}`}>
                      {ORDER_STATUS_LABEL[o.orderStatus] ?? o.orderStatus}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-400 text-xs">{o.createdAt?.slice(0, 10)}</td>
                  <td className="py-2 px-3">
                    {o.paymentGroupNo && (
                      <button
                        onClick={() => searchReceiptByGroupNo(o.paymentGroupNo!)}
                        className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded"
                      >
                        영수증
                      </button>
                    )}
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex gap-1 flex-wrap">
                      {/* 상태 변경 버튼 (PENDING → PAID/취소) */}
                      {(NEXT_ORDER_STATUSES[o.orderStatus] ?? []).map(s => (
                        <button
                          key={s}
                          onClick={() => handleStatusChange(o.orderNo, s)}
                          disabled={working === o.orderNo}
                          className={`text-xs px-2 py-1 rounded disabled:opacity-50 ${
                            s === 'CANCELLED'
                              ? 'bg-red-100 hover:bg-red-200 text-red-700'
                              : 'bg-sky-100 hover:bg-sky-200 text-sky-700'
                          }`}
                        >
                          {ORDER_STATUS_LABEL[s]}
                        </button>
                      ))}

                      {/* 환불 요청 버튼 — PAID/ORDER_COMPLETE이고 환불 기록 없을 때만 */}
                      {(o.orderStatus === 'PAID' || o.orderStatus === 'ORDER_COMPLETE') &&
                        !refundedOrders.has(o.orderNo) && (
                        <button
                          onClick={() => openRefundModal(o)}
                          disabled={working === o.orderNo}
                          className="text-xs px-2 py-1 rounded bg-orange-100 hover:bg-orange-200 text-orange-700 disabled:opacity-50"
                        >
                          환불 요청
                        </button>
                      )}

                      {/* 환불 처리됨 표시 */}
                      {(o.orderStatus === 'PAID' || o.orderStatus === 'ORDER_COMPLETE') &&
                        refundedOrders.has(o.orderNo) && (
                        <span className="text-xs px-2 py-1 rounded bg-slate-100 text-slate-400">환불처리중</span>
                      )}

                      {o.orderStatus !== 'PAID' && o.orderStatus !== 'ORDER_COMPLETE' &&
                        !(NEXT_ORDER_STATUSES[o.orderStatus]?.length) && (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && orders.length === 0 && (
                <tr><td colSpan={10} className="py-6 text-center text-slate-400 text-sm">주문이 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 영수증 조회 */}
      <div className="border-t border-slate-200 pt-6">
        <h2 className="text-lg font-bold text-slate-800 mb-4">영수증 조회</h2>
        <div className="flex gap-2 items-center mb-4">
          <input
            className="border border-slate-300 rounded px-3 py-2 text-sm flex-1 max-w-sm font-mono"
            placeholder="결제그룹번호 (paymentGroupNo) 입력"
            value={receiptInput}
            onChange={e => setReceiptInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && searchReceipt()}
          />
          <button onClick={searchReceipt} className="px-4 py-2 bg-sky-600 text-white text-sm rounded-lg hover:bg-sky-700">조회</button>
        </div>

        {receiptLoading && <p className="text-slate-400 text-sm">로딩 중...</p>}
        {receiptError && <p className="text-red-500 text-sm">{receiptError}</p>}

        {receipt.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="mb-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
              <div><span className="text-slate-500">결제그룹: </span><span className="font-mono text-xs">{receiptGroupNo}</span></div>
              <div><span className="text-slate-500">결제수단: </span><span>{receipt[0].payMethod}</span></div>
              <div><span className="text-slate-500">수령인: </span><span>{receipt[0].receiverName}</span></div>
              <div><span className="text-slate-500">연락처: </span><span>{receipt[0].receiverPhone}</span></div>
              <div className="col-span-2"><span className="text-slate-500">배송지: </span><span>{receipt[0].deliveryAddress}</span></div>
              <div><span className="text-slate-500">결제일시: </span><span className="text-xs">{receipt[0].paidAt?.slice(0, 16).replace('T', ' ')}</span></div>
              <div><span className="text-slate-500">총 결제금액: </span><span className="font-bold text-sky-600">{receipt[0].paymentAmount?.toLocaleString()}원</span></div>
            </div>
            <table className="w-full text-sm mt-3">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1.5 text-left font-medium">주문번호</th>
                  <th className="py-1.5 text-left font-medium">상품명</th>
                  <th className="py-1.5 text-left font-medium">옵션</th>
                  <th className="py-1.5 text-right font-medium">수량</th>
                  <th className="py-1.5 text-right font-medium">단가</th>
                  <th className="py-1.5 text-right font-medium">소계</th>
                </tr>
              </thead>
              <tbody>
                {receipt.map((r, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="py-1.5 font-mono text-xs text-slate-400">{r.orderNo}</td>
                    <td className="py-1.5">{r.productName}</td>
                    <td className="py-1.5 text-slate-500 text-xs">{r.optionName ?? '-'}</td>
                    <td className="py-1.5 text-right">{r.quantity}</td>
                    <td className="py-1.5 text-right">{r.price?.toLocaleString()}원</td>
                    <td className="py-1.5 text-right font-medium">{r.subtotal?.toLocaleString()}원</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 환불 요청 모달 */}
      {refundModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-1">환불 요청 접수</h3>
            <p className="text-xs text-slate-400 font-mono mb-5">{refundModal.orderNo}</p>

            <form onSubmit={handleRefundSubmit} className="space-y-4">
              {/* 환불 구분 */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-2">환불 구분</label>
                <div className="flex gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      value="CANCEL"
                      checked={refundType === 'CANCEL'}
                      onChange={() => setRefundType('CANCEL')}
                      className="accent-sky-600"
                    />
                    <span className="text-sm text-slate-700">배송 전 취소</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      value="SHIPPING_REFUND"
                      checked={refundType === 'SHIPPING_REFUND'}
                      onChange={() => setRefundType('SHIPPING_REFUND')}
                      className="accent-sky-600"
                    />
                    <span className="text-sm text-slate-700">배송중 환불</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      value="REFUND"
                      checked={refundType === 'REFUND'}
                      onChange={() => setRefundType('REFUND')}
                      className="accent-sky-600"
                    />
                    <span className="text-sm text-slate-700">배송 후 반품</span>
                  </label>
                </div>
              </div>

              {/* 환불 금액 */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">환불 금액</label>
                <div className="relative">
                  <input
                    type="number"
                    value={refundAmount}
                    onChange={e => setRefundAmount(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 pr-8"
                    required
                    min={1}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">원</span>
                </div>
              </div>

              {/* 환불 사유 */}
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1.5">환불 사유</label>
                <textarea
                  value={refundReason}
                  onChange={e => setRefundReason(e.target.value)}
                  placeholder="환불 사유를 입력하세요"
                  rows={3}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none"
                  required
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setRefundModal(null)}
                  disabled={refundLoading}
                  className="flex-1 py-2.5 border border-slate-300 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={refundLoading}
                  className="flex-1 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-sm font-bold disabled:opacity-50"
                >
                  {refundLoading ? '처리 중...' : '환불 요청 접수'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
