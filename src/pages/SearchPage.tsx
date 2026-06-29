import { useEffect, useState } from 'react';
import { useLocation, useSearch } from 'wouter';
import { Heart, Star } from 'lucide-react';
import { fetchProducts, fetchProductOptions } from '@/api/product';
import { addCartItem } from '@/api/cart';
import type { Product } from '@/types';
import Header from '@/components/Header';

export default function SearchPage() {
  const [, navigate] = useLocation();
  const search = useSearch();
  const query = new URLSearchParams(search).get('q') ?? '';

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [wishlist, setWishlist] = useState<number[]>([]);

  useEffect(() => {
    if (!query.trim()) { setProducts([]); return; }
    setLoading(true);
    fetchProducts({ productName: query, productStatus: 1, size: 50 })
      .then(page => setProducts(page.content))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [query]);

  async function handleAddToCart(product: Product) {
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
  }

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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            {products.map(product => (
              <div
                key={product.productId}
                className="premium-card overflow-hidden flex flex-col h-full cursor-pointer transition-all duration-200 hover:shadow-lg"
                onClick={() => navigate(`/product/${product.productId}`)}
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
                    onClick={e => { e.stopPropagation(); handleToggleWishlist(product.productId); }}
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
                  <div className="flex items-center gap-0.5 mb-2 md:mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3 h-3 md:w-3.5 md:h-3.5 text-slate-300" />
                    ))}
                  </div>
                  <div className="mb-3 md:mb-4">
                    <span className="text-base md:text-lg font-bold text-slate-800">₩{product.productPrice.toLocaleString()}</span>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); handleAddToCart(product); }}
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
    </div>
  );
}