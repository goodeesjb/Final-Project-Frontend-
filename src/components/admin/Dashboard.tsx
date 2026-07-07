import { useEffect, useState } from 'react';
import { TrendingUp, ShoppingCart, AlertTriangle, MessageSquare, RefreshCw } from 'lucide-react';
import { fetchOrderList } from '@/api/order';
import { fetchInventoryList } from '@/features/inventory/api/inventory';
import { getInquiries } from '@/features/inquiry/api/inquiry';
import type { OrderListDto, Inventory } from '@/types';
import type { InquiryItem } from '@/features/inquiry/api/inquiry';

const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: '결제 대기',
  PAID: '결제 완료',
  CANCELLED: '취소됨',
};

const ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  PAID: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

const DELIVERY_STATUS_LABELS: Record<string, string> = {
  READY: '배송 준비',
  SHIPPED: '배송 중',
  DELIVERED: '배송 완료',
};

function isToday(dateStr: string) {
  const today = new Date();
  const d = new Date(dateStr);
  return (
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate()
  );
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-xs text-slate-400 font-medium">{label}</p>
        <p className="text-2xl font-bold text-slate-800 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export default function Dashboard({ onLowStockClick }: { onLowStockClick?: (productId: number, productOptionId: number | null) => void }) {
  const [orders, setOrders] = useState<OrderListDto[]>([]);
  const [inventory, setInventory] = useState<Inventory[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  async function load() {
    setLoading(true);
    try {
      const [o, inv, inq] = await Promise.allSettled([fetchOrderList(), fetchInventoryList(), getInquiries()]);
      if (o.status === 'fulfilled') setOrders(o.value ?? []);
      if (inv.status === 'fulfilled') setInventory(inv.value ?? []);
      if (inq.status === 'fulfilled') setInquiries(inq.value ?? []);
      setLastUpdated(new Date());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const todayOrders = orders.filter(o => o.createdAt && isToday(o.createdAt));
  const todaySales = todayOrders.reduce((sum, o) => sum + (o.totalAmount ?? 0), 0);
  const todayOrderCount = todayOrders.length;
  // 상품 옵션 단위로 재고 부족 그룹화 계산
  interface LowStockOptionItem {
    optionKey: string;
    productId: number;
    productOptionId: number | null;
    productName: string;
    optionName: string | null;
    totalStock: number;
    safetyQuantity: number;
    lowStock: boolean;
  }

  const groupedLowStockOptions = (() => {
    const map = new Map<string, LowStockOptionItem>();
    for (const item of inventory) {
      const key = item.productOptionId ? `opt-${item.productOptionId}` : `prod-${item.productId}`;
      const existing = map.get(key);
      if (existing) {
        existing.totalStock += item.stockQuantity;
        existing.safetyQuantity = Math.max(existing.safetyQuantity, item.safetyQuantity);
      } else {
        map.set(key, {
          optionKey: key,
          productId: item.productId,
          productOptionId: item.productOptionId,
          productName: item.productName,
          optionName: item.optionName,
          totalStock: item.stockQuantity,
          safetyQuantity: item.safetyQuantity,
          lowStock: false
        });
      }
    }
    return Array.from(map.values())
      .map(opt => {
        opt.lowStock = opt.totalStock <= opt.safetyQuantity;
        return opt;
      })
      .filter(opt => opt.lowStock);
  })();

  const totalOptionsCount = new Set(
    inventory.map(item => item.productOptionId ? `opt-${item.productOptionId}` : `prod-${item.productId}`)
  ).size;

  const pendingInquiries = inquiries.filter(i => i.status === 'PENDING');
  const recentInquiries = [...inquiries]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);
  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-slate-800">대시보드</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            마지막 갱신: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 border border-slate-300 px-3 py-1.5 rounded-lg disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          새로고침
        </button>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="오늘 매출"
          value={loading ? '...' : `${todaySales.toLocaleString()}원`}
          sub={`주문 ${todayOrderCount}건 합계`}
          icon={TrendingUp}
          color="bg-sky-100 text-sky-600"
        />
        <StatCard
          label="오늘 주문 수"
          value={loading ? '...' : `${todayOrderCount}건`}
          sub={`전체 주문 ${orders.length}건`}
          icon={ShoppingCart}
          color="bg-violet-100 text-violet-600"
        />
        <StatCard
          label="재고 부족 상품"
          value={loading ? '...' : `${groupedLowStockOptions.length}개`}
          sub={`전체 재고 ${totalOptionsCount}종`}
          icon={AlertTriangle}
          color={groupedLowStockOptions.length > 0 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}
        />
        <StatCard
          label="미답변 문의"
          value={loading ? '...' : `${pendingInquiries.length}건`}
          sub={`전체 문의 ${inquiries.length}건`}
          icon={MessageSquare}
          color={pendingInquiries.length > 0 ? 'bg-amber-100 text-amber-600' : 'bg-green-100 text-green-600'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        {/* 최근 주문 */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-700 mb-4">최근 주문</h3>
          {loading ? (
            <p className="text-sm text-slate-400">로딩 중...</p>
          ) : recentOrders.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">주문 내역이 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 text-left text-xs">
                    <th className="pb-2 font-medium">주문번호</th>
                    <th className="pb-2 font-medium">상품명</th>
                    <th className="pb-2 font-medium">금액</th>
                    <th className="pb-2 font-medium">상태</th>
                    <th className="pb-2 font-medium">일시</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {recentOrders.map(order => (
                    <tr key={order.orderNo} className="hover:bg-slate-50">
                      <td className="py-2 pr-3 font-mono text-xs text-slate-400 truncate max-w-[90px]">
                        {order.orderNo?.slice(-8)}
                      </td>
                      <td className="py-2 pr-3 text-slate-700 truncate max-w-[120px]">
                        {order.productName}
                      </td>
                      <td className="py-2 pr-3 text-slate-800 font-medium whitespace-nowrap">
                        {(order.totalAmount ?? 0).toLocaleString()}원
                      </td>
                      <td className="py-2 pr-3">
                        {order.deliveryStatus ? (
                          <span className="px-1.5 py-0.5 rounded text-xs bg-blue-100 text-blue-700">
                            {DELIVERY_STATUS_LABELS[order.deliveryStatus] ?? order.deliveryStatus}
                          </span>
                        ) : (
                          <span className={`px-1.5 py-0.5 rounded text-xs ${ORDER_STATUS_COLORS[order.orderStatus] ?? 'bg-slate-100 text-slate-600'}`}>
                            {ORDER_STATUS_LABELS[order.orderStatus] ?? order.orderStatus}
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-slate-400 text-xs whitespace-nowrap">
                        {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 재고 부족 알림 */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            재고 부족 알림
            {groupedLowStockOptions.length > 0 && (
              <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                {groupedLowStockOptions.length}
              </span>
            )}
          </h3>
          {loading ? (
            <p className="text-sm text-slate-400">로딩 중...</p>
          ) : groupedLowStockOptions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-2xl mb-1">✅</p>
              <p className="text-sm text-slate-400">재고 부족 상품 없음</p>
            </div>
          ) : (
            <ul className="space-y-2 max-h-64 overflow-y-auto">
              {groupedLowStockOptions.map(item => (
                <li
                  key={item.optionKey}
                  onClick={() => onLowStockClick?.(item.productId, item.productOptionId)}
                  className="flex items-center justify-between p-2.5 bg-red-50 rounded-lg border border-red-100 cursor-pointer hover:bg-red-100 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate">
                      {item.productName}
                      {item.optionName && <span className="text-xs text-slate-500 ml-1">({item.optionName})</span>}
                    </p>
                    <p className="text-xs text-slate-400">
                      안전재고 {item.safetyQuantity}개
                    </p>
                  </div>
                  <span className="ml-2 text-sm font-bold text-red-600 whitespace-nowrap">
                    {item.totalStock}개
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 문의사항 */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-slate-400" />
          최근 문의
          {pendingInquiries.length > 0 && (
            <span className="bg-amber-500 text-white text-xs rounded-full px-2 py-0.5 font-bold">
              미답변 {pendingInquiries.length}
            </span>
          )}
        </h3>
        {loading ? (
          <p className="text-sm text-slate-400">로딩 중...</p>
        ) : recentInquiries.length === 0 ? (
          <div className="text-center py-8 text-slate-400">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-200" />
            <p className="text-sm">문의 내역이 없습니다.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {recentInquiries.map(inq => (
              <div key={inq.inquiryId} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">{inq.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{inq.name} · {inq.type} · {new Date(inq.createdAt).toLocaleDateString()}</p>
                </div>
                <span className={`flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full border ${
                  inq.status === 'PENDING'
                    ? 'bg-amber-50 text-amber-600 border-amber-200'
                    : 'bg-emerald-50 text-emerald-600 border-emerald-200'
                }`}>
                  {inq.status === 'PENDING' ? '미답변' : '답변완료'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}