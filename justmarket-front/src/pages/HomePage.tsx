import { Heart, Star, Truck, Clock, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import type { Popup, Banner } from "@/types";
import { fetchActivePopups } from "@/api/popup";
import { fetchActiveBanners } from "@/api/banner";
import PopupModal from "@/components/PopupModal";
import BannerSlider from "@/components/BannerSlider";
import Header from "@/components/Header";

interface Product {
  id: number;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  rating: number;
  reviews: number;
  badge?: string;
  badgeType?: 'sale' | 'new' | 'premium';
  salesCount?: number;
}


const BEST_TABS = ['전체', '채소', '과일', '유제품', '육류', '해산물', '베이커리', '음료', '간식'] as const;
type BestTab = typeof BEST_TABS[number];
type BestProduct = Product & { badgeType: 'sale' | 'new' | 'premium'; salesCount: number; category: BestTab };

const _bestRaw: BestProduct[] = [
  { id: 101, name: "유기농 시금치 500g", price: 3900, originalPrice: 5500, image: "/products/spinach.svg", rating: 4.8, reviews: 892, badge: "베스트", badgeType: "premium", salesCount: 4821, category: "채소" },
  { id: 102, name: "제주 감귤 3kg", price: 14900, originalPrice: 19900, image: "/products/citrus.svg", rating: 4.9, reviews: 1243, badge: "베스트", badgeType: "premium", salesCount: 6302, category: "과일" },
  { id: 103, name: "목장 신선우유 1L", price: 2900, image: "/products/milk.svg", rating: 4.7, reviews: 634, badge: "베스트", badgeType: "premium", salesCount: 3917, category: "유제품" },
  { id: 104, name: "한우 등심 200g", price: 28900, originalPrice: 35000, image: "/products/beef.svg", rating: 4.9, reviews: 512, badge: "특가", badgeType: "sale", salesCount: 2145, category: "육류" },
  { id: 105, name: "생새우 500g", price: 9900, image: "/products/shrimp.svg", rating: 4.6, reviews: 388, badge: "신상", badgeType: "new", salesCount: 1893, category: "해산물" },
  { id: 106, name: "크루아상 6개입", price: 6900, originalPrice: 8900, image: "/products/croissant.svg", rating: 4.8, reviews: 741, badge: "베스트", badgeType: "premium", salesCount: 3456, category: "베이커리" },
  { id: 107, name: "유기농 녹차 티백 30입", price: 7900, image: "/products/greentea.svg", rating: 4.7, reviews: 556, badge: "베스트", badgeType: "premium", salesCount: 2788, category: "음료" },
  { id: 108, name: "믹스넛 200g", price: 8900, originalPrice: 11900, image: "/products/nuts.svg", rating: 4.8, reviews: 923, badge: "특가", badgeType: "sale", salesCount: 5124, category: "간식" },
];
const bestProducts = _bestRaw.sort((a, b) => b.salesCount - a.salesCount);


export default function Home() {
  const [cartCount, setCartCount] = useState(0);
  const [, navigate] = useLocation();
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [bestTab, setBestTab] = useState<BestTab>('전체');
  const [popups, setPopups] = useState<Popup[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);

  useEffect(() => {
    fetchActivePopups().then(setPopups);
    fetchActiveBanners().then(setBanners);
  }, []);

  const handleAddToCart = (_productId: number) => {
    setCartCount(cartCount + 1);
  };

  const handleToggleWishlist = (productId: number) => {
    setWishlist(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleProductClick = (productId: number) => {
    navigate(`/product/${productId}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <Header cartCount={cartCount} />


      {/* Hero Banner */}
      <BannerSlider banners={banners} />

      {/* Best Products */}
      <section className="bg-sky-50">
        <div className="container py-8 md:py-16">
          <div className="flex items-baseline gap-3 mb-5 md:mb-6">
            <h2 className="text-xl md:text-3xl font-bold text-slate-800">베스트 상품</h2>
            <span className="text-sm text-slate-400">판매량 기준</span>
          </div>

          {/* 탭 */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none mb-6">
            {BEST_TABS.map(tab => (
              <button
                key={tab}
                type="button"
                onClick={() => setBestTab(tab)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors
                  ${bestTab === tab
                    ? 'bg-sky-500 text-white border-sky-500'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-600'
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* 상품 그리드 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {(bestTab === '전체' ? bestProducts : bestProducts.filter(p => p.category === bestTab)).map((product) => (
              <div
                key={product.id}
                className="premium-card overflow-hidden flex flex-col h-full cursor-pointer transition-all duration-200 hover:shadow-lg"
                onClick={() => handleProductClick(product.id)}
              >
                <div className="relative w-full h-40 md:h-48 bg-slate-100 overflow-hidden group">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {product.badge && (
                    <div className={`absolute top-2 md:top-3 right-2 md:right-3 px-2 md:px-3 py-0.5 md:py-1 rounded-full text-xs font-bold text-white ${
                      product.badgeType === 'sale' ? 'bg-red-500' : product.badgeType === 'new' ? 'bg-green-500' : 'bg-indigo-600'
                    }`}>
                      {product.badge}
                    </div>
                  )}
                  <button
                    onClick={(e) => { e.stopPropagation(); handleToggleWishlist(product.id); }}
                    className="absolute top-2 md:top-3 left-2 md:left-3 p-1.5 md:p-2 bg-white/90 hover:bg-white rounded-full transition-colors duration-150 active:scale-95"
                  >
                    <Heart className={`w-4 h-4 md:w-5 md:h-5 ${wishlist.includes(product.id) ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
                  </button>
                </div>
                <div className="flex-1 p-3 md:p-4 flex flex-col">
                  <h3 className="font-semibold text-slate-800 mb-1 md:mb-2 line-clamp-2 text-sm md:text-base">{product.name}</h3>
                  {product.salesCount && (
                    <p className="text-xs text-slate-400 mb-1">판매 {product.salesCount.toLocaleString()}개</p>
                  )}
                  <div className="flex items-center gap-1 mb-2 md:mb-3">
                    <div className="flex items-center gap-0.5">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`w-3 h-3 md:w-3.5 md:h-3.5 ${i < Math.floor(product.rating) ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'}`} />
                      ))}
                    </div>
                    <span className="text-xs text-slate-600">({product.reviews})</span>
                  </div>
                  <div className="mb-3 md:mb-4">
                    <div className="flex items-baseline gap-2">
                      <span className="text-base md:text-lg font-bold text-slate-800">₩{product.price.toLocaleString()}</span>
                      {product.originalPrice && (
                        <span className="text-xs md:text-sm text-slate-400 line-through">₩{product.originalPrice.toLocaleString()}</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleAddToCart(product.id); }}
                    className="w-full bg-sky-500 hover:bg-sky-600 text-white py-2 rounded-lg font-semibold transition-all duration-150 active:scale-95 text-xs md:text-sm"
                  >
                    장바구니 추가
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white border-b border-border">
        <div className="container py-6 md:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 md:gap-8">
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-sky-100">
                  <Truck className="w-6 h-6 text-sky-600" />
                </div>
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold text-slate-800 mb-1">빠른 배송</h3>
                <p className="text-sm md:text-base text-slate-600">주문 후 24시간 이내 배송</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-sky-100">
                  <Clock className="w-6 h-6 text-sky-600" />
                </div>
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold text-slate-800 mb-1">신선 보장</h3>
                <p className="text-sm md:text-base text-slate-600">엄격한 품질 관리 시스템</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-sky-100">
                  <Shield className="w-6 h-6 text-sky-600" />
                </div>
              </div>
              <div>
                <h3 className="text-base md:text-lg font-semibold text-slate-800 mb-1">안전 거래</h3>
                <p className="text-sm md:text-base text-slate-600">100% 안전한 결제 보장</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Special Offers */}
      <section className="bg-white border-b border-border">
        <div className="container py-8 md:py-16">
          <h2 className="text-xl md:text-3xl font-bold text-slate-800 mb-6 md:mb-8">오늘의 특가</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <div className="relative h-48 md:h-64 rounded-lg overflow-hidden bg-gradient-to-br from-sky-400 to-sky-600 flex items-center justify-center p-6 md:p-8 hover:shadow-lg transition-shadow duration-150 cursor-pointer group">
              <div className="text-white text-center group-hover:scale-105 transition-transform duration-300">
                <p className="text-base md:text-lg font-semibold mb-2">신선 채소 세트</p>
                <p className="text-3xl md:text-4xl font-bold mb-2">50% OFF</p>
                <p className="text-xs md:text-sm opacity-90">오늘 자정까지만 유효</p>
              </div>
            </div>
            <div className="relative h-48 md:h-64 rounded-lg overflow-hidden bg-gradient-to-br from-indigo-400 to-indigo-600 flex items-center justify-center p-6 md:p-8 hover:shadow-lg transition-shadow duration-150 cursor-pointer group">
              <div className="text-white text-center group-hover:scale-105 transition-transform duration-300">
                <p className="text-base md:text-lg font-semibold mb-2">프리미엄 유제품</p>
                <p className="text-3xl md:text-4xl font-bold mb-2">30% OFF</p>
                <p className="text-xs md:text-sm opacity-90">신규 회원 한정</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-800 text-white">
        <div className="container py-8 md:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 mb-6 md:mb-8">
            <div>
              <h4 className="font-bold mb-3 md:mb-4 text-sm md:text-base">그냥마켓</h4>
              <p className="text-xs md:text-sm text-slate-300">신선함과 품질을 약속하는 프리미엄 쇼핑몰</p>
            </div>
            <div>
              <h4 className="font-bold mb-3 md:mb-4 text-sm md:text-base">고객 서비스</h4>
              <ul className="space-y-1 md:space-y-2 text-xs md:text-sm text-slate-300">
                <li><a href="#" className="hover:text-white transition-colors">자주 묻는 질문</a></li>
                <li><a href="#" className="hover:text-white transition-colors">배송 안내</a></li>
                <li><a href="#" className="hover:text-white transition-colors">반품 정책</a></li>
                <li><a href="#" className="hover:text-white transition-colors">1:1 문의</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-3 md:mb-4 text-sm md:text-base">회사</h4>
              <ul className="space-y-1 md:space-y-2 text-xs md:text-sm text-slate-300">
                <li><a href="#" className="hover:text-white transition-colors">회사 소개</a></li>
                <li><a href="#" className="hover:text-white transition-colors">채용 정보</a></li>
                <li><a href="#" className="hover:text-white transition-colors">뉴스</a></li>
                <li><a href="#" className="hover:text-white transition-colors">파트너십</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-3 md:mb-4 text-sm md:text-base">법적</h4>
              <ul className="space-y-1 md:space-y-2 text-xs md:text-sm text-slate-300">
                <li><a href="#" className="hover:text-white transition-colors">이용약관</a></li>
                <li><a href="#" className="hover:text-white transition-colors">개인정보 보호</a></li>
                <li><a href="#" className="hover:text-white transition-colors">쿠키 정책</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-700 pt-6 md:pt-8">
            <p className="text-xs md:text-sm text-slate-400 text-center">© 2026 그냥마켓. All rights reserved.</p>
          </div>
        </div>
      </footer>
      <PopupModal popups={popups} />
    </div>
  );
}
