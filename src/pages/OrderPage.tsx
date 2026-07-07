import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Plus, MapPin, X } from 'lucide-react';
import type { CartItem } from '@/types';
import Header from '@/components/Header';
import { getMyInfo } from '@/api/user';
import { getAddressList, saveAddress, deleteAddress } from '@/api/address';
import type { AddressItem } from '@/api/address';

interface AddressSaveRequest {
  recipient: string;
  phone: string;
  zipCode: string;
  address: string;
  detailAddress: string;
  isDefault: boolean;
}

interface DeliveryForm {
  memberId: string;
  loginId: string;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
}

export default function OrderPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [form, setForm] = useState<DeliveryForm>({
    memberId: '', loginId: '', receiverName: '', receiverPhone: '', deliveryAddress: '',
  });
  const [, navigate] = useLocation();

  const [addresses, setAddresses] = useState<AddressItem[]>([]);
  const [addrLoading, setAddrLoading] = useState(false);
  const [addrError, setAddrError] = useState('');
  const [addrForm, setAddrForm] = useState<AddressSaveRequest>({
    recipient: '', phone: '', zipCode: '', address: '', detailAddress: '', isDefault: false,
  });
  const [addrFormOpen, setAddrFormOpen] = useState(false);
  const [addrSaving, setAddrSaving] = useState(false);
  const [selectedAddressNo, setSelectedAddressNo] = useState<number | null>(null);

  function loadAddresses() {
    setAddrLoading(true); setAddrError('');
    getAddressList()
      .then(list => {
        setAddresses(list);
        const def = list.find(a => a.isDefault) ?? list[0];
        if (def) {
          setSelectedAddressNo(def.addressNo);
          setForm(f => ({ ...f, deliveryAddress: f.deliveryAddress || def.address }));
        }
      })
      .catch(e => setAddrError(e instanceof Error ? e.message : '주소를 불러오지 못했습니다.'))
      .finally(() => setAddrLoading(false));
  }

  async function handleAddrSave(e: React.FormEvent) {
    e.preventDefault();
    setAddrSaving(true);
    try {
      await saveAddress(addrForm);
      setAddrFormOpen(false);
      setAddrForm({ recipient: '', phone: '', zipCode: '', address: '', detailAddress: '', isDefault: false });
      loadAddresses();
    } catch (err: unknown) {
      setAddrError(err instanceof Error ? err.message : '저장 실패');
    } finally {
      setAddrSaving(false);
    }
  }

  async function handleAddrDelete(addressNo: number) {
    if (!confirm('이 배송지를 삭제할까요?')) return;
    try {
      await deleteAddress(addressNo);
      if (selectedAddressNo === addressNo) setSelectedAddressNo(null);
      loadAddresses();
    } catch (err: unknown) {
      setAddrError(err instanceof Error ? err.message : '삭제 실패');
    }
  }

  function handleAddressSelect(addr: AddressItem) {
    setSelectedAddressNo(addr.addressNo);
    setForm(f => ({ ...f, deliveryAddress: addr.address }));
  }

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
          setForm(f => ({
            ...f,
            memberId: String(u.userId ?? ''),
            loginId: u.loginId ?? '',
            receiverName: u.userName ?? u.name ?? '',
          }));
        } catch { /* ignore */ }
      }

      // DB에서 전화번호 조회 (배송지 목록은 loadAddresses가 따로 처리)
      try {
        const info = await getMyInfo();
        if (info) {
          setForm(f => ({
            ...f,
            receiverName: f.receiverName || info.name,
            receiverPhone: info.phone ?? '',
          }));
        }
      } catch { /* 미로그인 등 무시 */ }

      loadAddresses();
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

            {/* 이름 — 수정불가 */}
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">이름</label>
              <input type="text" value={form.receiverName} readOnly className={readonlyCls} />
            </div>

            {/* 배송지 관리 — 마이페이지 배송지관리 UI 이식 */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-500">배송지</label>
                <button
                  type="button"
                  onClick={() => setAddrFormOpen(v => !v)}
                  className="flex items-center gap-1 px-2.5 py-1 bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> 배송지 추가
                </button>
              </div>

              {addrError && <p className="text-red-500 text-xs bg-red-50 border border-red-200 rounded px-3 py-2 mb-3">{addrError}</p>}

              {addrFormOpen && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-3 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">수령인 *</label>
                      <input className={inputCls} placeholder="수령인" required value={addrForm.recipient} onChange={e => setAddrForm(f => ({ ...f, recipient: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">전화번호 *</label>
                      <input className={inputCls} placeholder="010-0000-0000" required value={addrForm.phone} onChange={e => setAddrForm(f => ({ ...f, phone: e.target.value }))} />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">우편번호</label>
                      <input className={inputCls} placeholder="12345" value={addrForm.zipCode} onChange={e => setAddrForm(f => ({ ...f, zipCode: e.target.value }))} />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-slate-500 mb-1">주소 *</label>
                      <input className={inputCls} placeholder="기본 주소" required value={addrForm.address} onChange={e => setAddrForm(f => ({ ...f, address: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">상세 주소</label>
                    <input className={inputCls} placeholder="상세 주소 (동/호수 등)" value={addrForm.detailAddress} onChange={e => setAddrForm(f => ({ ...f, detailAddress: e.target.value }))} />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={addrForm.isDefault} onChange={e => setAddrForm(f => ({ ...f, isDefault: e.target.checked }))} className="accent-sky-500" />
                    기본 배송지로 설정
                  </label>
                  <div className="flex gap-2 pt-1">
                    <button type="button" onClick={handleAddrSave} disabled={addrSaving} className="flex-1 py-2 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700 disabled:opacity-50">
                      {addrSaving ? '저장 중...' : '저장'}
                    </button>
                    <button type="button" onClick={() => setAddrFormOpen(false)} className="px-4 py-2 bg-slate-100 text-slate-600 text-sm rounded-lg hover:bg-slate-200">취소</button>
                  </div>
                </div>
              )}

              {addrLoading ? (
                <p className="text-slate-400 text-sm">불러오는 중...</p>
              ) : addresses.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-6">등록된 배송지가 없습니다. 배송지를 추가해주세요.</p>
              ) : (
                <div className="space-y-2">
                  {addresses.map(addr => (
                    <div
                      key={addr.addressNo}
                      onClick={() => handleAddressSelect(addr)}
                      className={`border rounded-xl p-3 flex items-start gap-3 cursor-pointer ${selectedAddressNo === addr.addressNo ? 'border-sky-400 bg-sky-50' : 'border-slate-200'}`}
                    >
                      <MapPin className={`w-4 h-4 mt-0.5 flex-shrink-0 ${selectedAddressNo === addr.addressNo ? 'text-sky-500' : 'text-slate-400'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-sm font-semibold text-slate-800">{addr.recipient}</span>
                          {addr.isDefault && <span className="text-xs px-1.5 py-0.5 bg-sky-500 text-white rounded-full font-semibold">기본</span>}
                        </div>
                        <p className="text-sm text-slate-600">{addr.address}</p>
                      </div>
                      <button type="button" onClick={e => { e.stopPropagation(); handleAddrDelete(addr.addressNo); }} className="p-1 text-slate-300 hover:text-red-400 transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!form.deliveryAddress}
              className="w-full mt-2 py-3.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition-colors text-sm disabled:opacity-50"
            >
              다음 — 결제하기 →
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}