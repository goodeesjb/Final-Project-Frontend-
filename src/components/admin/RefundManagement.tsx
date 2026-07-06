import { useEffect, useState } from 'react';
import { fetchRefundList, updateRefundStatus } from '@/api/refund';
import type { RefundListDto } from '@/types';

const STATUS_COLORS: Record<string, string> = {
  REQUESTED: 'bg-yellow-100 text-yellow-700',
  PROCESSING: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-green-100 text-green-700',
  REJECTED: 'bg-red-100 text-red-700',
};

const NEXT_STATUSES: Record<string, string[]> = {
  REQUESTED: ['PROCESSING'],
  PROCESSING: ['COMPLETED', 'REJECTED'],
};

const NEXT_STATUS_LABELS: Record<string, string> = {
  PROCESSING: '처리중',
  COMPLETED: '승인',
  REJECTED: '거절',
};

const TYPE_LABELS: Record<string, string> = {
  CANCEL: '배송 전 취소',
  SHIPPING_REFUND: '배송중 환불',
  REFUND: '반품',
};

export default function RefundManagement() {
  const [refunds, setRefunds] = useState<RefundListDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [working, setWorking] = useState<number | null>(null);

  async function load() {
    setLoading(true); setError('');
    try {
      const params: Record<string, string> = {};
      if (filterStatus) params.refundStatus = filterStatus;
      setRefunds(await fetchRefundList(params));
    } catch (e: any) {
      setError(e.message ?? '조회 실패');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, [filterStatus]);

  async function handleStatusChange(refundId: number, newStatus: string) {
    const label = NEXT_STATUS_LABELS[newStatus] ?? newStatus;
    if (!window.confirm(`환불 상태를 "${label}"으로 변경하시겠습니까?`)) return;
    setWorking(refundId);
    try {
      await updateRefundStatus(refundId, newStatus);
      await load();
    } catch (e: any) {
      alert(e.message ?? '상태 변경 실패');
    } finally {
      setWorking(null);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-slate-800">환불 관리</h2>
        <div className="flex items-center gap-2">
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
          >
            <option value="">전체</option>
            <option value="REQUESTED">환불요청</option>
            <option value="PROCESSING">처리 중</option>
            <option value="COMPLETED">완료</option>
            <option value="REJECTED">거절</option>
          </select>
          <button onClick={load} className="text-sm text-slate-500 hover:text-slate-700 border border-slate-300 px-3 py-1.5 rounded-lg">새로고침</button>
        </div>
      </div>

      {error && <p className="text-red-500 text-sm mb-4 bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</p>}
      {loading && <p className="text-slate-400 text-sm">로딩 중...</p>}

      {!loading && refunds.filter(r => r.refundId != null).length === 0 && (
        <p className="text-slate-400 text-sm py-12 text-center">환불 요청 내역이 없습니다.</p>
      )}

      {refunds.filter(r => r.refundId != null).length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-left">
                <th className="pb-3 font-medium">주문번호</th>
                <th className="pb-3 font-medium">상품명</th>
                <th className="pb-3 font-medium">고객명</th>
                <th className="pb-3 font-medium">구분</th>
                <th className="pb-3 font-medium">환불금액</th>
                <th className="pb-3 font-medium">사유</th>
                <th className="pb-3 font-medium">상태</th>
                <th className="pb-3 font-medium">요청일</th>
                <th className="pb-3 font-medium">처리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {refunds.filter(r => r.refundId != null).map((refund, idx) => {
                const nextStatuses = NEXT_STATUSES[refund.refundStatus ?? ''] ?? [];
                return (
                  <tr key={`${refund.orderNo}-${idx}`} className="hover:bg-slate-50">
                    <td className="py-3 pr-3 font-mono text-xs text-slate-600">{refund.orderNo}</td>
                    <td className="py-3 pr-3 text-slate-800 max-w-[120px] truncate">{refund.productName}</td>
                    <td className="py-3 pr-3 text-slate-700">{refund.memberName}</td>
                    <td className="py-3 pr-3">
                      <span className="px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-600">
                        {refund.refundType ? (TYPE_LABELS[refund.refundType] ?? refund.refundType) : '-'}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-medium text-slate-800">
                      {refund.refundAmount != null ? `${refund.refundAmount.toLocaleString()}원` : '-'}
                    </td>
                    <td className="py-3 pr-3 text-slate-500 max-w-[150px] truncate" title={refund.reason ?? ''}>
                      {refund.reason ?? '-'}
                    </td>
                    <td className="py-3 pr-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        refund.refundStatus
                          ? (STATUS_COLORS[refund.refundStatus] ?? 'bg-slate-100 text-slate-600')
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {refund.refundStatusLabel ?? '-'}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-slate-400 text-xs">
                      {refund.createdAt ? new Date(refund.createdAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="py-3">
                      <div className="flex gap-1">
                        {nextStatuses.map(s => (
                          <button
                            key={s}
                            onClick={() => handleStatusChange(refund.refundId!, s)}
                            disabled={working === refund.refundId}
                            className={`text-xs px-2 py-1 rounded disabled:opacity-50 ${
                              s === 'REJECTED'
                                ? 'bg-red-100 hover:bg-red-200 text-red-700'
                                : 'bg-sky-100 hover:bg-sky-200 text-sky-700'
                            }`}
                          >
                            {NEXT_STATUS_LABELS[s]}
                          </button>
                        ))}
                        {nextStatuses.length === 0 && (
                          <span className="text-xs text-slate-400">
                            {refund.refundId == null ? '—' : '완료'}
                          </span>
                        )}
                      </div>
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
