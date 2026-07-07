import { useEffect, useState } from 'react';
import { fetchOrderList } from '@/api/order';
import { updateDeliveryStatus, updateTrackingNo } from '@/api/delivery';
import type { OrderListDto } from '@/types';

const STATUS_LABELS: Record<string, string> = {
  READY: '배송 준비',
  SHIPPED: '배송 중',
  DELIVERED: '배송 완료',
};

const STATUS_NEXT: Record<string, string> = {
  READY: 'SHIPPED',
  SHIPPED: 'DELIVERED',
};

const STATUS_COLORS: Record<string, string> = {
  READY: 'bg-yellow-100 text-yellow-700',
  SHIPPED: 'bg-blue-100 text-blue-700',
  DELIVERED: 'bg-green-100 text-green-700',
};

export default function DeliveryManagement() {
  const [orders, setOrders] = useState<OrderListDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trackingInputs, setTrackingInputs] = useState<Record<string, string>>({});
  const [working, setWorking] = useState<string | null>(null);

  async function load() {
    setLoading(true); setError('');
    try { setOrders(await fetchOrderList()); }
    catch (e: any) { setError(e.message ?? '조회 실패'); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, []);

  async function handleStatusUpdate(orderNo: string, nextStatus: string) {
    if (!window.confirm(`배송 상태를 "${STATUS_LABELS[nextStatus]}"으로 변경하시겠습니까?`)) return;
    setWorking(orderNo);
    try {
      await updateDeliveryStatus(orderNo, nextStatus);
      await load();
    } catch (e: any) {
      alert(e.message ?? '상태 변경 실패');
    } finally {
      setWorking(null);
    }
  }

  async function handleTrackingSubmit(orderNo: string) {
    const trackingNo = trackingInputs[orderNo]?.trim();
    if (!trackingNo) { alert('운송장 번호를 입력해주세요.'); return; }
    setWorking(orderNo + '_tracking');
    try {
      await updateTrackingNo(orderNo, trackingNo);
      setTrackingInputs(prev => ({ ...prev, [orderNo]: '' }));
      alert('운송장 번호가 등록되었습니다.');
      await load();
    } catch (e: any) {
      alert(e.message ?? '운송장 등록 실패');
    } finally {
      setWorking(null);
    }
  }

  const deliveryOrders = orders.filter(o => o.deliveryStatus !== null);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-800">배송 관리</h2>
        <button onClick={load} className="text-sm text-slate-500 hover:text-slate-700 border border-slate-300 px-3 py-1.5 rounded-lg">새로고침</button>
      </div>

      {error && <p className="text-red-500 text-sm mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</p>}
      {loading && <p className="text-slate-400 text-sm">로딩 중...</p>}

      {!loading && deliveryOrders.length === 0 && (
        <p className="text-slate-400 text-sm py-12 text-center">배송 정보가 없습니다.</p>
      )}

      {deliveryOrders.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-left">
                <th className="pb-3 font-medium">주문번호</th>
                <th className="pb-3 font-medium">상품명</th>
                <th className="pb-3 font-medium">고객명</th>
                <th className="pb-3 font-medium">배송 상태</th>
                <th className="pb-3 font-medium">운송장 번호</th>
                <th className="pb-3 font-medium">액션</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deliveryOrders.map(order => {
                const status = order.deliveryStatus ?? 'READY';
                const nextStatus = STATUS_NEXT[status];
                const isWorking = working === order.orderNo;
                return (
                  <tr key={order.orderNo} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">{order.orderNo}</td>
                    <td className="py-3 pr-4 text-slate-800">{order.productName}</td>
                    <td className="py-3 pr-4 text-slate-700">{order.memberName}</td>
                    <td className="py-3 pr-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[status] ?? 'bg-slate-100 text-slate-600'}`}>
                        {STATUS_LABELS[status] ?? status}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      {order.trackingNo ? (
                        <span className="font-mono text-xs text-slate-700 bg-slate-100 px-2 py-1 rounded">
                          {order.trackingNo}
                        </span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="운송장 번호"
                            value={trackingInputs[order.orderNo] ?? ''}
                            onChange={e => setTrackingInputs(prev => ({ ...prev, [order.orderNo]: e.target.value }))}
                            className="border border-slate-300 rounded px-2 py-1 text-xs w-32 focus:outline-none focus:ring-1 focus:ring-sky-400"
                          />
                          <button
                            onClick={() => handleTrackingSubmit(order.orderNo)}
                            disabled={working === order.orderNo + '_tracking'}
                            className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded disabled:opacity-50"
                          >
                            등록
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="py-3">
                      {nextStatus ? (
                        <button
                          onClick={() => handleStatusUpdate(order.orderNo, nextStatus)}
                          disabled={isWorking}
                          className="text-xs px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg disabled:opacity-50"
                        >
                          {isWorking ? '처리 중...' : `→ ${STATUS_LABELS[nextStatus]}`}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">완료</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
