import { Heart, Star, Truck, Clock, Shield } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import type { Popup, Banner, Product, Category } from "@/types";
import { fetchActivePopups } from "@/features/popup/api/popup";
import { fetchActiveBanners } from "@/features/banner/api/banner";
import { fetchProducts } from "@/api/product";
import { fetchReviewSummary } from "@/features/product/api/review";
import { fetchCategoryTreeUser } from "@/features/category/api/category";
import PopupModal from "@/features/popup/components/PopupModal";
import BannerSlider from "@/features/banner/components/BannerSlider";
import Header from "@/components/Header";
import AddToCartButton from "@/components/cart/AddToCartButton";
import StockOverlay from "@/components/cart/StockOverlay";
import { getImageUrl } from '@/core/utils/image';


export default function Home() {
  const [cartCount, setCartCount] = useState(0);
  const [, navigate] = useLocation();
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [reviewSummaries, setReviewSummaries] = useState<Record<number, { totalCount: number; averageRating: number }>>({});
  const [popups, setPopups] = useState<Popup[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [apiCategories, setApiCategories] = useState<Category[]>([]);

  useEffect(() => {
    fetchActivePopups().then(setPopups);
    fetchActiveBanners().then(setBanners);
    fetchProducts({ size: 100 })
      .then(page => setProducts(page.content.filter(p => p.status === 'SALE')))
      .catch(() => setProducts([]))
      .finally(() => setProductsLoading(false));
    fetchCategoryTreeUser().then(cats => {
      setApiCategories(cats);
      const params = new URLSearchParams(window.location.search);
      const code = Number(params.get('category'));
      if (code) {
        const parent = cats.find(cat => cat.subCategory?.some(sub => sub.categoryCode === code));
        if (parent) {
          setSelectedCategory(parent.categoryName);
          const sub = parent.subCategory?.find(s => s.categoryCode === code);
          if (sub) setSelectedSubCategory(sub.categoryName);
        }
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (products.length === 0) return;
    Promise.allSettled(products.map(p => fetchReviewSummary(p.productId).then(s => ({ id: p.productId, s }))))
      .then(results => {
        const map: Record<number, { totalCount: number; averageRating: number }> = {};
        for (const r of results) {
          if (r.status === 'fulfilled') map[r.value.id] = r.value.s;
        }
        setReviewSummaries(map);
      });
  }, [products]);

  const activeCat = apiCategories.find(c => c.categoryName === selectedCategory);

  const filteredProducts = selectedCategory === '전체'
    ? products
    : products.filter(p => {
        if (selectedSubCategory) return p.categoryName === selectedSubCategory;
        const subNames = activeCat?.subCategory?.map(s => s.categoryName) ?? [];
        return p.categoryName === selectedCategory || subNames.includes(p.categoryName ?? '');
      });

  const handleToggleWishlist = (productId: number) => {
    setWishlist(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleProductClick = (productId: number) => {
    navigate(`/product?id=${productId}`);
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

          {/* 대분류 탭 */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none mb-2">
            <button
              type="button"
              onClick={() => { setSelectedCategory('전체'); setSelectedSubCategory(null); }}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors
                ${selectedCategory === '전체'
                  ? 'bg-sky-500 text-white border-sky-500'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-600'
                }`}
            >
              전체
            </button>
            {apiCategories.map(cat => (
              <button
                key={cat.categoryCode}
                type="button"
                onClick={() => { setSelectedCategory(cat.categoryName); setSelectedSubCategory(null); }}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap border transition-colors
                  ${selectedCategory === cat.categoryName
                    ? 'bg-sky-500 text-white border-sky-500'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300 hover:text-sky-600'
                  }`}
              >
                {cat.categoryName}
              </button>
            ))}
          </div>

          {/* 중분류 탭 */}
          {activeCat && activeCat.subCategory && activeCat.subCategory.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none mb-6">
              <button
                type="button"
                onClick={() => setSelectedSubCategory(null)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-colors
                  ${selectedSubCategory === null
                    ? 'bg-slate-700 text-white border-slate-700'
                    : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400 hover:text-slate-700'
                  }`}
              >
                전체
              </button>
              {activeCat.subCategory.map(sub => (
                <button
                  key={sub.categoryCode}
                  type="button"
                  onClick={() => setSelectedSubCategory(sub.categoryName)}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-colors
                    ${selectedSubCategory === sub.categoryName
                      ? 'bg-slate-700 text-white border-slate-700'
                      : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400 hover:text-slate-700'
                    }`}
                >
                  {sub.categoryName}
                </button>
              ))}
            </div>
          )}
          {(!activeCat || !activeCat.subCategory || activeCat.subCategory.length === 0) && <div className="mb-2" />}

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
                        src={getImageUrl(product.productThumbnail)}
                        alt={product.productName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-300 text-xs">이미지 없음</div>
                    )}
                    <StockOverlay totalStock={product.totalStock} />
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
                    {product.type === 'REFRIGERATED' && (
                      <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-bold text-white bg-sky-500">냉장</div>
                    )}
                    {product.type === 'FROZEN' && (
                      <div className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[10px] font-bold text-white bg-indigo-600">냉동</div>
                    )}
                  </div>
                  <div className="flex-1 p-3 md:p-4 flex flex-col">
                    <h3 className="font-semibold text-slate-800 mb-1 md:mb-2 line-clamp-2 text-sm md:text-base">{product.productName}</h3>
                    {product.vendorName && (
                      <p className="text-xs text-slate-400 mb-1">{product.vendorName}</p>
                    )}
                    <div className="flex items-center gap-1 mb-2 md:mb-3 min-h-[20px]">
                      {reviewSummaries[product.productId]?.totalCount > 0 ? (
                        <>
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                          <span className="text-xs font-semibold text-slate-700">
                            {reviewSummaries[product.productId].averageRating.toFixed(1)}
                          </span>
                          <span className="text-xs text-slate-400">
                            ({reviewSummaries[product.productId].totalCount})
                          </span>
                        </>
                      ) : (
                        <span className="text-xs text-slate-300">리뷰 없음</span>
                      )}
                    </div>
                    <div className="mb-3 md:mb-4">
                      <span className="text-base md:text-lg font-bold text-slate-800">₩{product.productPrice.toLocaleString()}</span>
                    </div>
                    <AddToCartButton
                      product={product}
                      onAdded={() => setCartCount(prev => prev + 1)}
                    />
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

      {/* Footer */}
      <footer className="bg-slate-800 text-white">
        <div className="container py-8 md:py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-8 mb-6 md:mb-8">
            <div>
              <h4 className="font-bold mb-3 md:mb-4 text-sm md:text-base">그냥마켓</h4>
              <p className="text-xs md:text-sm text-slate-300">신선함과 품질을 약속하는 프리미엄 쇼핑몰</p>
            </div>
            <div>
              <h4 className="font-bold mb-3 md:mb-4 text-sm md:text-base">고객 서비스</h4>
              <ul className="space-y-1 md:space-y-2 text-xs md:text-sm text-slate-300">
                <li><a href="/customer-service" className="hover:text-white transition-colors">자주 묻는 질문</a></li>
                <li><a href="/customer-service" className="hover:text-white transition-colors">1:1 문의</a></li>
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
