 import { useState } from 'react';
import { Image, Layers, LayoutDashboard, Home, Menu, X, Tag, Building2, List, ShoppingCart, Package, Truck, RotateCcw, PieChart, ShoppingBag, MessageCircle, HeadphonesIcon, Users, type LucideIcon } from 'lucide-react';
import { useLocation } from 'wouter';
import BannerManagement from '@/components/admin/BannerManagement';
import PopupManagement from '@/components/admin/PopupManagement';
import InventoryManagement from '@/components/admin/InventoryManagement';
// import CategoryManagement from '@/components/admin/CategoryManagement';
// import VendorManagement from '@/components/admin/VendorManagement';
import TagManagement from '@/features/tag/TagManagement';
import OrderManagement from '@/components/admin/OrderManagement';
// import ProductManagement from '@/components/admin/ProductManagement';
import DeliveryManagement from '@/components/admin/DeliveryManagement';
import RefundManagement from '@/components/admin/RefundManagement';
import Dashboard from '@/components/admin/Dashboard';
import ChatManagement from '@/components/admin/ChatManagement';
import InquiryManagement from '@/components/admin/InquiryManagement';
import FaqManagement from '@/components/admin/FaqManagement';

// 방금 만든 UserManagement 컴포넌트 불러오기
import UserManagement from '@/components/admin/UserManagement';

type Section = 'dashboard' | 'banner' | 'popup' | 'product' | 'inventory' | 'category' | 'vendor' | 'tag' | 'order' | 'delivery' | 'refund' | 'chat' | 'inquiry' | 'faq' | 'user';

const NAV: { key: Section; label: string; icon: LucideIcon; group?: string }[] = [
  { key: 'dashboard', label: '대시보드', icon: PieChart, group: '홈' },
  { key: 'banner', label: '배너 관리', icon: Image, group: '콘텐츠' },
  { key: 'popup', label: '팝업 관리', icon: Layers, group: '콘텐츠' },
  // { key: 'category', label: '카테고리 관리', icon: List, group: '상품' },
  // { key: 'vendor', label: '업체 관리', icon: Building2, group: '상품' },
  { key: 'tag', label: '태그 관리', icon: Tag, group: '상품' },
  // { key: 'product', label: '상품 관리', icon: Package, group: '상품' },
  { key: 'inventory', label: '재고 관리', icon: LayoutDashboard, group: '상품' },
  { key: 'user', label: '회원 관리', icon: Users, group: '운영' },
  { key: 'order', label: '주문 관리', icon: ShoppingCart, group: '운영' },
  { key: 'delivery', label: '배송 관리', icon: Truck, group: '운영' },
  { key: 'refund', label: '환불 관리', icon: RotateCcw, group: '운영' },
  { key: 'chat', label: '채팅 상담', icon: MessageCircle, group: '고객센터' },
  { key: 'inquiry', label: '1:1 문의', icon: HeadphonesIcon, group: '고객센터' },
  { key: 'faq', label: 'FAQ 관리', icon: List, group: '고객센터' },
];

export default function AdminPage() {
  const [section, setSection] = useState<Section>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* 모바일 오버레이 */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-20 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* 사이드바 */}
      <aside className={`fixed md:static inset-y-0 left-0 z-30 w-60 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-sky-500 rounded-xl flex items-center justify-center shadow-sm flex-shrink-0">
              <ShoppingBag className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <div className="leading-none">
              <p className="font-extrabold text-slate-800 tracking-tight">그냥마켓</p>
              <p className="text-[10px] text-slate-400 font-medium">관리자 패널</p>
            </div>
          </div>
          <button className="md:hidden" onClick={() => setSidebarOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
        </div>

        <nav className="flex-1 p-3 overflow-y-auto">
          {(['홈', '콘텐츠', '상품', '운영', '고객센터'] as const).map(group => (
            <div key={group} className="mb-3">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-1">{group}</p>
              {NAV.filter(n => n.group === group).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => { setSection(key); setSidebarOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    section === key ? 'bg-sky-50 text-sky-600' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${section === key ? 'text-sky-500' : 'text-slate-400'}`} />
                  {label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-200">
          <button
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-800 transition-colors"
          >
            <Home className="w-4 h-4 text-slate-400" />
            메인페이지로
          </button>
        </div>
      </aside>

      {/* 메인 영역 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 상단 헤더 */}
        <header className="bg-white border-b border-slate-200 px-5 p-5 flex items-center gap-4">
          <button className="md:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="w-5 h-5 text-slate-600" />
          </button>
          <div aria-hidden className="invisible flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl" />
            <div className="leading-none">
              <p className="font-extrabold tracking-tight">그냥마켓</p>
              <p className="text-[10px] font-medium">관리자 패널</p>
            </div>
          </div>
        </header>

        {/* 콘텐츠 */}
        <main className="flex-1 p-6 overflow-auto">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            {section === 'dashboard' && <Dashboard />}
            {section === 'banner' && <BannerManagement />}
            {section === 'popup' && <PopupManagement />}
            // {section === 'product' && <ProductManagement />}
            {section === 'inventory' && <InventoryManagement />}
            // {section === 'category' && <CategoryManagement />}
            // {section === 'vendor' && <VendorManagement />}
            {section === 'tag' && <TagManagement />}
            {section === 'order' && <OrderManagement />}
            {section === 'user' && <UserManagement />}
            {section === 'delivery' && <DeliveryManagement />}
            {section === 'refund' && <RefundManagement />}
            {section === 'chat' && <ChatManagement />}
            {section === 'inquiry' && <InquiryManagement />}
            {section === 'faq' && <FaqManagement />}
          </div>
        </main>
      </div>
    </div>
  );
}
