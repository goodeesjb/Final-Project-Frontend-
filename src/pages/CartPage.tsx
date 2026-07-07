import { useEffect, useState } from 'react';
import { fetchCart, updateCartItemQty, deleteCartItem } from '@/api/cart';
import type { CartItem } from '@/types';
import { useLocation } from 'wouter';
import Header from '@/components/Header';

export default function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [, navigate] = useLocation();

  async function load() {
    setLoading(true); setError('');
    try {
      const data = await fetchCart();
      setItems(data);
      setSelected(new Set(data.map(i => i.productId)));
    } catch (e: any) { setError(e.message ?? '조회 실패'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function toggleSelect(productId: number) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === items.length) setSelected(new Set());
    else setSelected(new Set(items.map(i => i.productId)));
  }

  async function handleQtyChange(productId: number, qty: number) {
    if (qty < 1) return;
    try { await updateCartItemQty(productId, qty); load(); }
    catch (e: any) { alert(e.message); }
  }

  async function handleDelete(productId: number) {
    try { await deleteCartItem(productId); load(); }
    catch (e: any) { alert(e.message); }
  }

  function handleOrder() {
    const selectedItems = items.filter(i => selected.has(i.productId));
    if (selectedItems.length === 0) { alert('주문할 상품을 선택해주세요.'); return; }
    sessionStorage.setItem('order_items', JSON.stringify(selectedItems));
    navigate('/order');
  }

  const selectedItems = items.filter(i => selected.has(i.productId));
  const total = selectedItems.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/')} className="text-slate-400 hover:text-slate-600 text-sm">← 쇼핑 계속하기</button>
        <h1 className="text-xl font-bold text-slate-800">장바구니</h1>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8">
        {loading && <p className="text-slate-400 text-sm">로딩 중...</p>}
        {error && <p className="text-red-500 text-sm">{error}</p>}

        {!loading && items.length === 0 && (
          <div className="text-center py-20">
            <p className="text-4xl mb-3">🛒</p>
            <p className="text-slate-500 text-lg">장바구니가 비어있습니다.</p>
            <button onClick={() => navigate('/')} className="mt-4 px-6 py-2 bg-sky-600 text-white rounded-lg hover:bg-sky-700">쇼핑 시작하기</button>
          </div>
        )}

        {items.length > 0 && (
          <>
            <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
              {/* 전체 선택 */}
              <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-t-xl">
                <input
                  type="checkbox"
                  checked={selected.size === items.length}
                  onChange={toggleAll}
                  className="w-4 h-4 accent-sky-600 cursor-pointer"
                />
                <span className="text-sm text-slate-600 font-medium">
                  전체 선택 ({selected.size}/{items.length})
                </span>
              </div>

              {items.map(item => (
                <div key={item.productId} className="flex items-center gap-4 p-4">
                  <input
                    type="checkbox"
                    checked={selected.has(item.productId)}
                    onChange={() => toggleSelect(item.productId)}
                    className="w-4 h-4 accent-sky-600 cursor-pointer flex-shrink-0"
                  />
                  <div className="w-14 h-14 bg-slate-100 rounded-lg flex items-center justify-center text-2xl flex-shrink-0">🛍</div>

                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-slate-800 truncate">{item.productName}</p>
                    {item.optionName && <p className="text-xs text-slate-400 truncate">{item.optionName}</p>}
                    <p className="text-sky-600 font-bold text-sm">{item.price.toLocaleString()}원</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleQtyChange(item.productId, item.quantity - 1)}
                      className="w-7 h-7 rounded border border-slate-300 text-slate-600 hover:bg-slate-50 text-sm font-bold"
                    >-</button>
                    <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                    <button
                      onClick={() => handleQtyChange(item.productId, item.quantity + 1)}
                      className="w-7 h-7 rounded border border-slate-300 text-slate-600 hover:bg-slate-50 text-sm font-bold"
                    >+</button>
                  </div>

                  <p className="w-24 text-right font-bold text-slate-700 text-sm">{(item.price * item.quantity).toLocaleString()}원</p>

                  <button onClick={() => handleDelete(item.productId)} className="text-slate-300 hover:text-red-500 text-lg ml-1">×</button>
                </div>
              ))}
            </div>

            <div className="mt-6 bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex justify-between items-center text-slate-600 mb-2">
                <span>선택 상품 ({selectedItems.length}개)</span>
                <span>{total.toLocaleString()}원</span>
              </div>
              <div className="flex justify-between items-center text-slate-600 mb-4">
                <span>배송비</span>
                <span className="text-sky-600 font-medium">무료</span>
              </div>
              <div className="flex justify-between items-center text-lg font-bold text-slate-800 pt-3 border-t border-slate-200">
                <span>총 결제 금액</span>
                <span className="text-sky-600">{total.toLocaleString()}원</span>
              </div>
              <button
                onClick={handleOrder}
                disabled={selected.size === 0}
                className="mt-4 w-full py-3 bg-sky-600 text-white font-bold rounded-xl hover:bg-sky-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                주문하기 ({selected.size}개)
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
