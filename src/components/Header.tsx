import { useState, useEffect, useRef } from 'react';
import { ShoppingCart, Search, Menu, X, User, LogOut, LogIn, ChevronDown, Package, Truck, Shield, ShoppingBag, LayoutGrid } from 'lucide-react';
import { useLocation } from 'wouter';
import { fetchProducts } from '@/api/product';
import type { Product } from '@/types';
import * as authApi from '../api/auth';

interface UserInfo {
  loginId: string;
  name: string;
  role?: string;
}

interface Props {
  cartCount?: number;
}

const NAV_LINKS = [
  { label: '베스트', href: '#best' },
  { label: '특가', href: '#sale' },
  { label: '신상품', href: '#new' },
  { label: '브랜드', href: '#brand' },
];

const CATEGORIES = [
  { id: 1, name: '채소', icon: '🥬' },
  { id: 2, name: '과일', icon: '🍎' },
  { id: 3, name: '유제품', icon: '🥛' },
  { id: 4, name: '육류', icon: '🥩' },
  { id: 5, name: '해산물', icon: '🦐' },
  { id: 6, name: '베이커리', icon: '🥐' },
  { id: 7, name: '음료', icon: '🧃' },
  { id: 8, name: '간식', icon: '🍪' },
];

export default function Header({ cartCount = 0 }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [user, setUser] = useState<UserInfo | null>(null);
  const [, navigate] = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [dropdownResults, setDropdownResults] = useState<Product[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownLoading, setDropdownLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function readUser() {
      const stored = localStorage.getItem('grmarket_user');
      if (stored) {
        try { setUser(JSON.parse(stored)); } catch { setUser(null); }
      } else {
        setUser(null);
      }
    }
    readUser();
    window.addEventListener('grmarket-auth-change', readUser);
    return () => window.removeEventListener('grmarket-auth-change', readUser);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 💡 서버랑 통신해야 하니까 함수 이름 앞에 꼭 'async'를 붙여야 해!
  async function handleLogout() {
    // 버튼 잘못 눌렀을 때를 대비한 안전장치
    if (!confirm('로그아웃 하시겠습니까?')) return;

    try {
      // 🚨 백엔드로 로그아웃 요청 쏘기 (DB 리프레시 토큰 파기 + 브라우저 스토리지 3종 세트 청소 완료)
      // auth.ts에 다 몰아넣었기 때문에 여기서 localStorage.removeItem을 또 쓸 필요가 없어!
      await authApi.logout();

      window.dispatchEvent(new Event('grmarket-auth-change'));
      setUser(null);
      setUserMenuOpen(false);

      navigate('/');
    } catch (error: any) {
      alert(error.message || '로그아웃 처리 중 문제가 발생했습니다.');
    }
  }

  function handleCartClick() {
    navigate('/cart');
  }

  function handleSearchChange(value: string) {
    setSearchQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setDropdownResults([]);
      setDropdownOpen(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setDropdownLoading(true);
      try {
        const page = await fetchProducts({ productName: value.trim(), productStatus: 1, size: 6 });
        setDropdownResults(page.content);
        setDropdownOpen(true);
      } catch {
        setDropdownResults([]);
      } finally {
        setDropdownLoading(false);
      }
    }, 300);
  }

  function handleSearchSubmit() {
    if (!searchQuery.trim()) return;
    setDropdownOpen(false);
    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  }

  function handleDropdownItemClick(product: Product) {
    setDropdownOpen(false);
    setSearchQuery(product.productName);
    navigate(`/search?q=${encodeURIComponent(product.productName)}`);
  }

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* 상단 유틸리티 바 */}
      <div className="bg-slate-800 text-white text-xs py-1.5 px-4 hidden md:block">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <span className="text-slate-300">신선함과 품질을 약속하는 프리미엄 쇼핑몰</span>
          <div className="flex items-center gap-4 text-slate-300">
            <span className="flex items-center gap-1"><Truck className="w-3 h-3" /> 24시간 배송</span>
            <span className="flex items-center gap-1"><Shield className="w-3 h-3" /> 안전 결제</span>
          </div>
        </div>
      </div>

      {/* 메인 헤더 */}
      <div className="border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-6">
          {/* 로고 */}
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2.5 flex-shrink-0 hover:opacity-80 transition-opacity"
          >
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-sky-500 rounded-xl flex items-center justify-center shadow-sm">
              <ShoppingBag className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-lg font-extrabold text-slate-800 tracking-tight hidden sm:inline">그냥마켓</span>
          </button>

          {/* 검색창 */}
          <div className="hidden md:flex flex-1 relative" ref={dropdownRef}>
            <input
              type="text"
              value={searchQuery}
              onChange={e => handleSearchChange(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleSearchSubmit();
                if (e.key === 'Escape') setDropdownOpen(false);
              }}
              placeholder="상품명, 브랜드, 카테고리 검색..."
              className="w-full pl-5 pr-14 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent bg-slate-50"
            />
            <button
              onClick={handleSearchSubmit}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-sky-500 hover:bg-sky-600 rounded-lg flex items-center justify-center transition-colors"
            >
              <Search className="w-4 h-4 text-white" />
            </button>

            {dropdownOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden">
                {dropdownLoading && (
                  <div className="px-4 py-3 text-sm text-slate-400">검색 중...</div>
                )}
                {!dropdownLoading && dropdownResults.length === 0 && (
                  <div className="px-4 py-3 text-sm text-slate-400">검색 결과가 없습니다</div>
                )}
                {!dropdownLoading && dropdownResults.map(product => (
                  <button
                    key={product.productId}
                    onClick={() => handleDropdownItemClick(product)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors text-left"
                  >
                    <div className="w-10 h-10 flex-shrink-0 rounded-lg bg-slate-100 overflow-hidden">
                      {product.productThumbnail ? (
                        <img src={product.productThumbnail} alt={product.productName} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300 text-[10px]">없음</div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-800 truncate">{product.productName}</p>
                      <p className="text-xs text-slate-400">
                        {product.categoryName ? `${product.categoryName} · ` : ''}₩{product.productPrice.toLocaleString()}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 우측 액션 */}
          <div className="flex items-center gap-2 ml-auto md:ml-0">
            {/* 장바구니 */}
            <button
              onClick={handleCartClick}
              className="relative flex items-center gap-2 px-3 py-2 hover:bg-sky-50 rounded-xl transition-colors group"
              title={user ? '장바구니' : '로그인 후 이용 가능'}
            >
              <ShoppingCart className="w-5 h-5 text-slate-600 group-hover:text-sky-600 transition-colors" />
              <span className="text-sm text-slate-600 hidden md:block group-hover:text-sky-600 transition-colors">장바구니</span>
              {cartCount > 0 && user && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </button>

            {user ? (
              /* 로그인 상태 */
              <div className="relative hidden sm:block">
                <button
                  onClick={() => setUserMenuOpen(v => !v)}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-sky-50 rounded-xl transition-colors group"
                >
                  <User className="w-5 h-5 text-sky-600" />
                  <span className="text-sm text-sky-600 font-medium">{user.name}</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white rounded-xl border border-slate-200 shadow-lg py-1 z-50">
                    <div className="px-4 py-2 border-b border-slate-100">
                      <p className="text-xs text-slate-400">로그인됨</p>
                      <p className="text-sm font-semibold text-slate-700">{user.name}</p>
                    </div>
                    <button
                      onClick={() => { setUserMenuOpen(false); navigate('/orders'); }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      <Package className="w-4 h-4 text-slate-400" />
                      주문 내역
                    </button>
                    <button
                      onClick={() => { setUserMenuOpen(false); navigate('/mypage'); }}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      <User className="w-4 h-4 text-slate-400" />
                      마이페이지
                    </button>
                    {user.role === 'ADMIN' && (
                      <button
                        onClick={() => { setUserMenuOpen(false); navigate('/admin'); }}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-emerald-600 hover:bg-emerald-50 transition-colors"
                      >
                        <Shield className="w-4 h-4" />
                        관리자 페이지
                      </button>
                    )}
                    <div className="border-t border-slate-100 mt-1 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        로그아웃
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* 비로그인 상태 */
              <button
                onClick={() => navigate('/login')}
                className="hidden sm:flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-xl transition-colors text-sm font-medium"
              >
                <LogIn className="w-4 h-4" />
                로그인
              </button>
            )}

            {/* 모바일 햄버거 */}
            <button
              onClick={() => setMobileOpen(v => !v)}
              className="md:hidden p-2 hover:bg-slate-50 rounded-xl transition-colors"
            >
              {mobileOpen ? <X className="w-5 h-5 text-slate-600" /> : <Menu className="w-5 h-5 text-slate-600" />}
            </button>
          </div>
        </div>

        {/* 모바일 검색 */}
        <div className="md:hidden px-6 pb-4">
          <div className="relative">
            <input
              type="text"
              placeholder="상품 검색..."
              className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 bg-slate-50"
            />
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
        </div>
      </div>

      {/* 네비게이션 바 */}
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center gap-1">
            {/* 카테고리 드롭다운 버튼 */}
            <button
              onClick={() => setCategoryOpen(v => !v)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-medium transition-colors border-b-2 ${
                categoryOpen
                  ? 'text-sky-600 border-sky-500 bg-sky-50'
                  : 'text-slate-600 border-transparent hover:text-sky-600 hover:bg-sky-50 hover:border-sky-500'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              카테고리
              <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${categoryOpen ? 'rotate-180' : ''}`} />
            </button>

            <div className="w-px h-5 bg-slate-200 mx-1" />

            {NAV_LINKS.map(link => (
              <a
                key={link.label}
                href={link.href}
                className="px-4 py-3 text-sm font-medium text-slate-600 hover:text-sky-600 hover:bg-sky-50 transition-colors border-b-2 border-transparent hover:border-sky-500"
              >
                {link.label}
              </a>
            ))}
            <span className="ml-2 px-2.5 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full">SALE</span>

            <button
              onClick={() => navigate('/customer-service')}
              className="ml-auto px-4 py-3 text-sm font-medium text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition-colors border-b-2 border-transparent hover:border-sky-500 flex-shrink-0"
            >
              고객센터
            </button>
          </div>
        </div>

        {/* 카테고리 드롭다운 패널 */}
        {categoryOpen && (
          <div className="border-t border-slate-100 bg-white shadow-md">
            <div className="max-w-7xl mx-auto px-6 py-4">
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => setCategoryOpen(false)}
                    className="flex flex-col items-center gap-1.5 p-3 rounded-xl hover:bg-sky-50 hover:shadow-sm transition-all duration-150 active:scale-95"
                  >
                    <span className="text-2xl">{cat.icon}</span>
                    <span className="text-xs font-semibold text-slate-700">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 모바일 메뉴 */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-slate-100 shadow-lg">
          <div className="px-4 py-3 space-y-1">
            {NAV_LINKS.map(link => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-600 rounded-lg transition-colors"
              >
                {link.label}
              </a>
            ))}
            <div className="border-t border-slate-100 pt-2 mt-2 space-y-1">
              {user ? (
                <>
                  <div className="px-4 py-2 text-xs text-slate-400">
                    <span className="font-medium text-slate-600">{user.name}</span> 님 환영합니다
                  </div>
                  <button
                    onClick={() => { setMobileOpen(false); navigate('/orders'); }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-sky-50 rounded-lg transition-colors"
                  >
                    <Package className="w-4 h-4 text-slate-400" />주문 내역
                  </button>
                  <button
                    onClick={() => { setMobileOpen(false); navigate('/mypage'); }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-sky-50 rounded-lg transition-colors"
                  >
                    <User className="w-4 h-4 text-slate-400" />마이페이지
                  </button>
                  {user.role === 'ADMIN' && (
                    <button
                      onClick={() => { setMobileOpen(false); navigate('/admin'); }}
                      className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                    >
                      <Shield className="w-4 h-4" />관리자 페이지
                    </button>
                  )}
                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <LogOut className="w-4 h-4" />로그아웃
                  </button>
                </>
              ) : (
                <button
                  onClick={() => { setMobileOpen(false); navigate('/login'); }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-xl transition-colors"
                >
                  <LogIn className="w-4 h-4" />로그인
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
