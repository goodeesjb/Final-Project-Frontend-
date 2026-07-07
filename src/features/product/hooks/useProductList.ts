import { useState, useEffect } from 'react';
import { fetchProductList, deleteProduct, restoreProduct } from '../api/product';
import type { Product } from '../../../types';

export function useProductList(
  addLog: (type: 'info' | 'success' | 'error', message: string) => void,
  refreshTrigger?: number
) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [productFilterStatus, setProductFilterStatus] = useState<number>(1);
  const [brokenImages, setBrokenImages] = useState<number[]>([]);
  
  // 페이징 상태 추가
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const PAGE_SIZE = 10;


  const loadProducts = async (page = currentPage, keyword = searchKeyword, status = productFilterStatus) => {
    setBrokenImages([]);
    setLoadingProducts(true);
    addLog('info', `상품 목록 조회 시작... (페이지: ${page + 1}, 검색어: "${keyword}", 상태필터: ${status})`);
    try {
      const pageData = await fetchProductList({ 
        page: page, 
        size: PAGE_SIZE, 
        productName: keyword,
        productStatus: status
      });
      setProducts(pageData.content || []);
      setTotalPages(pageData.totalPages || 0);
      setTotalElements(pageData.totalElements || 0);
      addLog('success', `상품 ${pageData.content?.length || 0}개 로드 성공 (상태: ${status}).`);
    } catch (err: any) {
      addLog('error', `상품 로드 실패: ${err.message}`);
    } finally {
      setLoadingProducts(false);
    }
  };


  // 검색어/필터 상태 변경 시 페이지를 0으로 초기화하고 조회
  useEffect(() => {
    setCurrentPage(0);
    loadProducts(0, searchKeyword, productFilterStatus);
  }, [searchKeyword, productFilterStatus]);

  // 페이지 및 외부 리프레시 트리거 변경 시 해당 페이지 조회
  useEffect(() => {
    loadProducts(currentPage, searchKeyword, productFilterStatus);
  }, [currentPage, refreshTrigger]);


  const handleDeleteProduct = async (productId: number, productName: string) => {
    if (!confirm(`상품 "${productName}"을 삭제(판매중지) 처리하시겠습니까?`)) return;
    try {
      await deleteProduct(productId);
      addLog('success', `상품 [${productName}] 삭제 완료.`);
      await loadProducts();
    } catch (err: any) {
      addLog('error', `상품 삭제 실패: ${err.message}`);
    }
  };

  const handleRestoreProduct = async (productId: number, productName: string) => {
    if (!confirm(`상품 "${productName}"을 판매 상태로 복구하시겠습니까?`)) return;
    try {
      await restoreProduct(productId);
      addLog('success', `상품 [${productName}] 복구 완료.`);
      await loadProducts();
    } catch (err: any) {
      addLog('error', `상품 복구 실패: ${err.message}`);
    }
  };

  return {
    products,
    loadingProducts,
    searchKeyword,
    setSearchKeyword,
    productFilterStatus,
    setProductFilterStatus,
    brokenImages,
    setBrokenImages,
    currentPage,
    setCurrentPage,
    totalPages,
    totalElements,
    loadProducts,
    handleDeleteProduct,
    handleRestoreProduct
  };
}

