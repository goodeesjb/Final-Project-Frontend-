import { useEffect, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { Heart, Star } from 'lucide-react';
import { fetchProducts } from '@/api/product';
import { fetchReviewSummary } from '@/features/product/api/review';
import type { Product } from '@/types';
import Header from '@/components/Header';
import AddToCartButton from '@/components/cart/AddToCartButton';
import StockOverlay from '@/components/cart/StockOverlay';
import { getImageUrl } from '@/core/utils/image';

export default function SearchPage() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search).get('q') ?? '';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [storageFilter, setStorageFilter] = useState<'ALL' | 'REFRIGERATED' | 'FROZEN' | 'ROOM_TEMP'>('ALL');
  const [reviewSummaries, setReviewSummaries] = useState<Record<number, { totalCount: number; averageRating: number }>>({});

  useEffect(() => {
    if (!query.trim()) { setProducts([]); return; }
    setLoading(true);
    setStorageFilter('ALL');
    fetchProducts({ productName: query, productStatus: 1, size: 50 })
      .then(page => setProducts(page.content))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [query]);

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

  const filteredProducts = storageFilter === 'ALL'
    ? products
    : products.filter(p => p.type === storageFilter);

  function handleToggleWishlist(productId: number) {
    setWishlist(prev =>
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header cartCount={cartCount} />
      <div className="max-w-7xl mx-auto px-6 py-8">
        {!query.trim() ? (
          <p className="text-slate-400 py-12 text-center">검색어를 입력해주세요.</p>
        ) : (
          <h1 className="text-xl font-bold text-slate-800 mb-6">
            '{query}' 검색 결과 {!loading && `${products.length}개`}
          </h1>
        )}

        {loading && <p className="text-slate-400 text-sm">불러오는 중...</p>}

        {!loading && query && products.length === 0 && (
          <p className="text-slate-400 text-sm py-12 text-center">
            '{query}'에 대한 검색 결과가 없습니다.
          </p>
        )}

        {!loading && products.length > 0 && (
          <>
            <div className="flex gap-2 mb-4">
              {(['ALL', 'REFRIGERATED', 'FROZEN', 'ROOM_TEMP'] as const).map(type => {
                const labels = { ALL: '전체', REFRIGERATED: '냉장', FROZEN: '냉동', ROOM_TEMP: '상온' };
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setStorageFilter(type)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors
                      ${storageFilter === type
                        ? type === 'REFRIGERATED' ? 'bg-sky-500 text-white border-sky-500'
                          : type === 'FROZEN' ? 'bg-indigo-600 text-white border-indigo-600'
                          : type === 'ROOM_TEMP' ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-slate-700 text-white border-slate-700'
                        : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400 hover:text-slate-700'
                      }`}
                  >
                    {labels[type]}
                  </button>
                );
              })}
            </div>
            {filteredProducts.length === 0 ? (
              <p className="text-slate-400 text-sm py-12 text-center">해당 보관 유형의 결과가 없습니다.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                {filteredProducts.map(product => (
                  <div
                    key={product.productId}
                    className="premium-card overflow-hidden flex flex-col h-full cursor-pointer transition-all duration-200 hover:shadow-lg"
                    onClick={() => navigate(`/product?id=${product.productId}`)}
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
                        onClick={e => { e.stopPropagation(); handleToggleWishlist(product.productId); }}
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
                      <div className="flex items-center gap-1 mb-2 md:mb-3 min-h-5">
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
          </>
        )}
      </div>
    </div>
  );
}