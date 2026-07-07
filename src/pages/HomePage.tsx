import { Heart, Star, Truck, Clock, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import type { Popup, Banner, Product } from "@/types";
import { fetchActivePopups } from "@/api/popup";
import { fetchActiveBanners } from "@/api/banner";
import { fetchProducts, fetchProductOptions } from "@/api/dump/product";
import { addCartItem } from "@/api/cart";
import PopupModal from "@/components/PopupModal";
import BannerSlider from "@/components/BannerSlider";
import Header from "@/components/Header";

export default function Home() {
  const [cartCount, setCartCount] = useState(0);
  const [, navigate] = useLocation();
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [bestTab, setBestTab] = useState('전체');
  const [popups, setPopups] = useState<Popup[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);

  useEffect(() => {
    fetchActivePopups().then(setPopups);
    fetchActiveBanners().then(setBanners);
    fetchProducts({ size: 100 })
      .then(page => setProducts(page.content.filter(p => p.status === 'SALE')))
      .catch(() => setProducts([]))
      .finally(() => setProductsLoading(false));
  }, []);

  const categories = ['전체', ...Array.from(new Set(products.map(p => p.categoryName).filter(Boolean) as string[]))];
  const filteredProducts = bestTab === '전체' ? products : products.filter(p => p.categoryName === bestTab);

  const handleAddToCart = async (product: Product) => {
    try {
      const options = await fetchProductOptions(product.productId);
      const productOptionId = options.length > 0 ? options[0].productOptionId : null;
      await addCartItem({
        productId: product.productId,
        productOptionId,
        productName: product.productName,
        price: product.productPrice,
        quantity: 1,
      });
      setCartCount(prev => prev + 1);
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '장바구니 추가 실패');
    }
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
            <h2 className="text-xl md:text-3xl font-bold text-slate-800">상품 목록</h2>
          </div>

          {/* 카테고리 탭 */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none mb-6">
            {categories.map(tab => (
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
          {productsLoading ? (
            <p className="text-slate-400 text-sm">불러오는 중...</p>
          ) : filteredProducts.length === 0 ? (
            <p className="text-slate-400 text-sm">등록된 상품이 없습니다.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {filteredProducts.map((product) => (
                <div
                  key={product.productId}
                  className="premium-card overflow-hidden flex flex-col h-full cursor-pointer transition-all duration-200 hover:shadow-lg"
                  onClick={() => handleProductClick(product.productId)}
                >
                  <div className="relative w-full h-40 md:h-48 bg-slate-100 overflow-hidden group">
                    {product.productThumbnail ? (
                      <img
                        src={product.productThumbnail}
                        alt={product.productName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300 text-xs">이미지 없음</div>
                    )}
                    {product.categoryName && (
                      <div className="absolute top-2 md:top-3 right-2 md:right-3 px-2 md:px-3 py-0.5 md:py-1 rounded-full text-xs font-bold text-white bg-indigo-600">
                        {product.categoryName}
                      </div>
                    )}
                    <button
                      onClick={(e) => { e.stopPropagation(); handleToggleWishlist(product.productId); }}
                      className="absolute top-2 md:top-3 left-2 md:left-3 p-1.5 md:p-2 bg-white/90 hover:bg-white rounded-full transition-colors duration-150 active:scale-95"
                    >
                      <Heart className={`w-4 h-4 md:w-5 md:h-5 ${wishlist.includes(product.productId) ? 'fill-red-500 text-red-500' : 'text-slate-400'}`} />
                    </button>
                  </div>
                  <div className="flex-1 p-3 md:p-4 flex flex-col">
                    <h3 className="font-semibold text-slate-800 mb-1 md:mb-2 line-clamp-2 text-sm md:text-base">{product.productName}</h3>
                    {product.vendorName && (
                      <p className="text-xs text-slate-400 mb-1">{product.vendorName}</p>
                    )}
                    <div className="flex items-center gap-1 mb-2 md:mb-3">
                      <div className="flex items-center gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3 h-3 md:w-3.5 md:h-3.5 text-slate-300" />
                        ))}
                      </div>
                    </div>
                    <div className="mb-3 md:mb-4">
                      <span className="text-base md:text-lg font-bold text-slate-800">₩{product.productPrice.toLocaleString()}</span>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleAddToCart(product); }}
                      className="w-full bg-sky-500 hover:bg-sky-600 text-white py-2 rounded-lg font-semibold transition-all duration-150 active:scale-95 text-xs md:text-sm"
                    >
                      장바구니 추가
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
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
