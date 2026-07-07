import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  RefreshCw, 
  Edit, 
  Trash2, 
  ChevronRight,
  Package,
  Layers,
  X,
  Check,
  Eye,
  EyeOff,
  RotateCcw,
  Image as ImageIcon,
  FileImage,
  Building2
} from 'lucide-react';
import { 
  fetchProductList, 
  fetchProductDetail,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
  fetchOptionsByProductId, 
  createProductOption,
  updateProductOption,
  deleteProductOption,
  restoreProductOption
} from '../../features/product/api/product';
import type { ProductOption } from '../../features/product/api/product';
import { fetchCategoryList } from '../../features/category/api/category';
import { fetchVendorList } from '../../features/vendor/api/vendor';
import { searchTags } from '../../features/product/api/tag';
import type { Product, Vendor } from '../../types';

// 새로 격리한 독립 컴포넌트 임포트
import { VendorManagementModal } from '../../features/vendor/components/VendorManagementModal';
import { ImageViewerForPreview } from '../../features/product/components/ImagePreviewer';
import { InventoryColumn } from '../../features/inventory/components/InventoryColumn';
import { BatchCreateForm } from '../../features/inventory/components/BatchCreateForm';

// 헬퍼: 파일명 리스트를 가져와 File 객체 배열로 변환하는 함수
const convertServerPathsToFiles = async (productContent: string): Promise<File[]> => {
  if (!productContent) return [];
  const parts = productContent.split(',');
  const isImagesList = parts.every(part => part.trim().match(/\.(jpeg|jpg|gif|png|webp|svg)$/i));
  if (!isImagesList || parts.length === 0) return [];
  
  const filePromises = parts.map(async (name) => {
    const trimmedName = name.trim();
    try {
      const response = await fetch(`/uploads/${trimmedName}`);
      if (!response.ok) throw new Error("Image load failed");
      const blob = await response.blob();
      return new File([blob], trimmedName, { type: blob.type });
    } catch (e) {
      console.error("Failed to load existing image as file: " + trimmedName, e);
      return new File([new Blob()], trimmedName, { type: 'image/jpeg' });
    }
  });
  return Promise.all(filePromises);
};

// 상세 이미지 개별 미리보기 아이템 컴포넌트
interface DetailImagePreviewItemProps {
  file: File;
  index: number;
  totalCount: number;
  onMove: (index: number, direction: 'up' | 'down') => void;
  onRemove: (index: number) => void;
  onHover: (file: File | null) => void;
}

const DetailImagePreviewItem = ({ file, index, totalCount, onMove, onRemove, onHover }: DetailImagePreviewItemProps) => {
  return (
    <div 
      className="relative flex items-center justify-between w-full border border-slate-200 bg-white hover:border-indigo-300 shadow-sm rounded-xl px-3 py-1.5 gap-3 transition-all duration-200"
    >
      <div className="flex items-center gap-2 overflow-hidden flex-1">
        {/* 1. 번호 */}
        <span className="text-[10px] text-slate-400 font-mono font-bold bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200/50 select-none">
          {index + 1}.
        </span>
        {/* 2. 아이콘 */}
        <div 
          onMouseEnter={() => onHover(file)}
          onMouseLeave={() => onHover(null)}
          className="p-1.5 bg-slate-50 text-slate-400 rounded-lg hover:text-indigo-500 hover:bg-indigo-50 transition-colors cursor-help"
          title="마우스 호버 시 이미지 미리보기"
        >
          <FileImage size={14} />
        </div>
        {/* 3. 파일명 */}
        <span className="text-[11px] text-slate-600 font-semibold truncate select-none" title={file.name}>
          {file.name}
        </span>
      </div>
      
      {/* 4. 화살표 및 5. X 버튼 */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => onMove(index, 'up')}
          className="p-1 text-slate-400 hover:text-indigo-600 disabled:text-slate-200 text-[10px]"
          title="위로 이동"
        >
          ▲
        </button>
        <button
          type="button"
          disabled={index === totalCount - 1}
          onClick={() => onMove(index, 'down')}
          className="p-1 text-slate-400 hover:text-indigo-600 disabled:text-slate-200 text-[10px]"
          title="아래로 이동"
        >
          ▼
        </button>
        <div className="h-3 w-[1px] bg-slate-200 mx-1" />
        <button
          type="button"
          onClick={() => onRemove(index)}
          className="p-1 text-slate-400 hover:text-rose-600 transition-colors"
          title="삭제"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};

export default function IntegratedInventoryPlayground() {
  // --- 상태 관리 ---
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [selectedOption, setSelectedOption] = useState<ProductOption | null>(null);
  
  // 마우스 오버 전역 이미지 뷰어용 상태
  const [hoveredPreviewFile, setHoveredPreviewFile] = useState<File | string | null>(null);
  
  // 공통 마스터 데이터
  const [categoryList, setCategoryList] = useState<any[]>([]);
  const [vendorList, setVendorList] = useState<any[]>([]);

  // 로딩 & 검색
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');

  // 1단계 상품 필터 상태 (1: 판매중, -1: 삭제됨)
  const [productFilterStatus, setProductFilterStatus] = useState<number>(1);

  // --- 상품 CRUD 모달용 상태 ---
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  // 상품 폼 필드
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodType, setProdType] = useState('3'); // 1:냉장, 2:냉동, 3:상온
  const [prodContent, setProdContent] = useState('');
  const [selectedParentCode, setSelectedParentCode] = useState('');
  const [selectedChildCode, setSelectedChildCode] = useState('');
  const [prodVendorId, setProdVendorId] = useState('');
  const [prodTags, setProdTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [searchedTags, setSearchedTags] = useState<any[]>([]);
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);

  // 파일 업로드 상태 (썸네일 + 설명 상세 다중 이미지)
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [detailImageFiles, setDetailImageFiles] = useState<File[]>([]);

  // 이미지 에러 대체 트래킹 상태
  const [brokenImages, setBrokenImages] = useState<number[]>([]);
  const [selectedProductImageBroken, setSelectedProductImageBroken] = useState(false);

  // --- 2단계: 옵션 CRUD용 상태 ---
  const [showDeletedOptions, setShowDeletedOptions] = useState(false);
  const [showAddOptionForm, setShowAddOptionForm] = useState(false);
  const [newOptName, setNewOptName] = useState('');
  const [newOptAddPrice, setNewOptAddPrice] = useState('0');
  const [newOptIsPromotion, setNewOptIsPromotion] = useState(false);

  // --- 업체 관리 모달 상태 ---
  const [showVendorModal, setShowVendorModal] = useState(false);

  // 옵션 수정 상태
  const [editingOptId, setEditingOptId] = useState<number | null>(null);
  const [editOptName, setEditOptName] = useState('');
  const [editOptAddPrice, setEditOptAddPrice] = useState('0');
  const [editOptIsPromotion, setEditOptIsPromotion] = useState(false);

  // 콘솔 로그
  const [logs, setLogs] = useState<{ id: string; time: string; type: 'info' | 'success' | 'error'; message: string }[]>([]);

  // --- 로그 기록 함수 ---
  const addLog = (type: 'info' | 'success' | 'error', message: string) => {
    const time = new Date().toLocaleTimeString('ko-KR', { hour12: false });
    setLogs(prev => [
      { id: Math.random().toString(), time, type, message },
      ...prev.slice(0, 49)
    ]);
  };

  // --- 마스터 데이터 로드 ---
  const loadMasterData = async () => {
    try {
      const categories = await fetchCategoryList();
      setCategoryList(categories);
      const vendors = await fetchVendorList(1);
      setVendorList(vendors);
    } catch (err: any) {
      addLog('error', `마스터 데이터(카테고리/업체) 로드 실패: ${err.message}`);
    }
  };

  useEffect(() => {
    loadMasterData();
    loadProducts(searchKeyword, 1);
  }, []);

  // 태그 검색 디바운스
  useEffect(() => {
    if (!tagInput.trim()) {
      setSearchedTags([]);
      setShowTagSuggestions(false);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const data = await searchTags(tagInput.trim(), 8);
        setSearchedTags(data);
        setShowTagSuggestions(true);
      } catch (err) {
        console.error('태그 검색 실패', err);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [tagInput]);

  // 선택된 상품 변경 시 이미지 에러 상태 초기화
  useEffect(() => {
    setSelectedProductImageBroken(false);
  }, [selectedProduct]);

  // 재고 변동 후 상품/옵션 화면 재고 뱃지 실시간 동기화 헬퍼
  const refreshStockStatus = async () => {
    await Promise.all([
      loadProducts(searchKeyword, productFilterStatus),
      selectedProduct ? loadOptions(selectedProduct.productId, true) : Promise.resolve()
    ]).catch(err => console.error('재고 변동 동기화 실패:', err));
  };

  // 1. 상품 목록 조회
  const loadProducts = async (keyword = '', status = productFilterStatus) => {
    setBrokenImages([]);
    setLoadingProducts(true);
    addLog('info', `상품 목록 조회 시작... (검색어: "${keyword}", 상태필터: ${status})`);
    try {
      const pageData = await fetchProductList({ 
        page: 0, 
        size: 100, 
        productName: keyword,
        productStatus: status
      });
      setProducts(pageData.content || []);
      addLog('success', `상품 ${pageData.content?.length || 0}개 로드 성공 (상태: ${status}).`);
    } catch (err: any) {
      addLog('error', `상품 로드 실패: ${err.message}`);
    } finally {
      setLoadingProducts(false);
    }
  };

  // 다중 상세 이미지 순서 이동 핸들러
  const moveDetailImage = (index: number, direction: 'up' | 'down') => {
    const nextIndex = direction === 'up' ? index - 1 : index + 1;
    if (nextIndex < 0 || nextIndex >= detailImageFiles.length) return;
    
    setDetailImageFiles(prev => {
      const list = [...prev];
      const temp = list[index];
      list[index] = list[nextIndex];
      list[nextIndex] = temp;
      return list;
    });
  };
  
  // 다중 상세 이미지 삭제 핸들러
  const removeDetailImage = (index: number) => {
    setDetailImageFiles(prev => {
      const filtered = prev.filter((_, i) => i !== index);
      if (filtered.length === 0) {
        setProdContent('');
      }
      return filtered;
    });
  };

  // 상품 등록 모달 열기
  const openProductCreateModal = () => {
    setEditingProduct(null);
    setProdName('');
    setProdPrice('');
    setProdType('3');
    setProdContent('');
    setSelectedParentCode('');
    setSelectedChildCode('');
    setProdVendorId('');
    setProdTags([]);
    setTagInput('');
    setThumbnailFile(null);
    setDetailImageFiles([]);
    setShowProductModal(true);
  };

  // 상품 수정 모달 열기 및 세팅
  const openProductEditModal = async (p: Product) => {
    setEditingProduct(p);
    setProdName('');
    setProdPrice('');
    setProdType('3');
    setProdContent('');
    setProdTags([]);
    setSelectedParentCode('');
    setSelectedChildCode('');
    setProdVendorId('');
    setThumbnailFile(null);
    setDetailImageFiles([]);
    setShowProductModal(true);

    setLoadingDetail(true);
    addLog('info', `상품 ID ${p.productId} 상세 정보 조회 중...`);
    try {
      const detail = await fetchProductDetail(p.productId);
      setProdName(detail.productName);
      setProdPrice(String(detail.productPrice));
      setProdType(String(detail.productType || '3'));
      setProdContent(detail.productContent || '');
      setProdTags(detail.tags || []);
      setProdVendorId(String((detail as any).vendorId || ''));
      
      const catCode = (detail as any).categoryCode;
      if (catCode) {
        const isParent = categoryList.some(c => c.categoryCode === catCode);
        if (isParent) {
          setSelectedParentCode(String(catCode));
          setSelectedChildCode('');
        } else {
          const parent = categoryList.find(parentCat => 
            parentCat.subCategory?.some((c: any) => c.categoryCode === catCode)
          );
          if (parent) {
            setSelectedParentCode(String(parent.categoryCode));
            setSelectedChildCode(String(catCode));
          }
        }
      } else {
        setSelectedParentCode('');
        setSelectedChildCode('');
      }

      if (detail.productContent) {
        addLog('info', '기존 설명 이미지 파일 다운로드 및 역변환 복원 중...');
        const existingFiles = await convertServerPathsToFiles(detail.productContent);
        setDetailImageFiles(existingFiles);
      }

      addLog('success', `상품 수정 상세 데이터 로드 완료.`);
    } catch (err: any) {
      addLog('error', `상품 상세 데이터 조회 실패: ${err.message}`);
      setShowProductModal(false);
    } finally {
      setLoadingDetail(false);
    }
  };

  // 상품 저장 실행
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return alert('상품명을 입력하십시오.');
    if (!prodPrice.trim()) return alert('가격을 입력하십시오.');

    const finalCatCode = selectedChildCode || selectedParentCode;
    const dto = {
      productName: prodName.trim(),
      productPrice: Number(prodPrice),
      productType: Number(prodType),
      productThumbnail: editingProduct ? editingProduct.productThumbnail : '',
      productContent: prodContent.trim(),
      categoryCode: finalCatCode ? Number(finalCatCode) : null,
      vendorId: prodVendorId ? Number(prodVendorId) : null,
      tagNames: prodTags,
      optionName: '기본 옵션',
      additionalPrice: 0,
      isPromotion: false
    };

    try {
      if (editingProduct) {
        addLog('info', `상품 ID ${editingProduct.productId} 수정 요청 중 (썸네일/상세이미지 포함)...`);
        await updateProduct(
          editingProduct.productId, 
          dto, 
          thumbnailFile || undefined, 
          detailImageFiles.length > 0 ? detailImageFiles : undefined
        );
        addLog('success', `상품 수정 완료.`);
      } else {
        addLog('info', `신규 상품 등록 요청 중 (썸네일/상세이미지 포함)...`);
        await createProduct(
          dto, 
          thumbnailFile || undefined, 
          detailImageFiles.length > 0 ? detailImageFiles : undefined
        );
        addLog('success', `신규 상품 등록 완료 (대표 기본 옵션 자동 생성됨).`);
      }
      
      setThumbnailFile(null);
      setDetailImageFiles([]);
      setShowProductModal(false);
      setEditingProduct(null);
      
      if (selectedProduct) {
        setSelectedProductImageBroken(false);
        const updated = await fetchProductDetail(selectedProduct.productId);
        setSelectedProduct(updated);
      }

      loadProducts(searchKeyword, productFilterStatus);
    } catch (err: any) {
      addLog('error', `상품 저장 실패: ${err.message}`);
    }
  };

  // 상품 삭제
  const handleDeleteProduct = async (productId: number, productName: string) => {
    if (!confirm(`상품 "${productName}"을 정말 삭제(판매중지) 처리하시겠습니까?`)) return;
    addLog('info', `상품 ID ${productId} 삭제 중...`);
    try {
      await deleteProduct(productId);
      addLog('success', `상품 삭제 완료.`);
      if (selectedProduct?.productId === productId) {
        setSelectedProduct(null);
        setOptions([]);
        setSelectedOption(null);
      }
      loadProducts(searchKeyword, productFilterStatus);
    } catch (err: any) {
      addLog('error', `상품 삭제 실패: ${err.message}`);
    }
  };

  // 상품 복구
  const handleRestoreProduct = async (productId: number, productName: string) => {
    addLog('info', `상품 ID ${productId} 판매 복구 중...`);
    try {
      await restoreProduct(productId);
      addLog('success', `상품 복구 완료.`);
      loadProducts(searchKeyword, productFilterStatus);
    } catch (err: any) {
      addLog('error', `상품 복구 실패: ${err.message}`);
    }
  };

  // 2. 옵션 목록 조회
  const loadOptions = async (productId: number, keepSelection = false, includeDeleted = showDeletedOptions) => {
    setLoadingOptions(true);
    if (!keepSelection) {
      setOptions([]);
      setSelectedOption(null);
      setShowAddOptionForm(false);
      setEditingOptId(null);
    }
    addLog('info', `상품 ID ${productId} 옵션 목록 조회 시작... (삭제옵션포함: ${includeDeleted})`);
    try {
      const optionList = await fetchOptionsByProductId(productId, includeDeleted);
      setOptions(optionList);
      
      if (keepSelection && selectedOption) {
        const updatedOpt = optionList.find(o => o.productOptionId === selectedOption.productOptionId);
        if (updatedOpt) {
          setSelectedOption(updatedOpt);
        } else {
          setSelectedOption(null);
        }
      }
      
      addLog('success', `옵션 ${optionList.length}개 로드 성공.`);
    } catch (err: any) {
      addLog('error', `옵션 로드 실패: ${err.message}`);
    } finally {
      setLoadingOptions(false);
    }
  };

  // 옵션 등록
  const handleCreateOption = async () => {
    if (!selectedProduct) return;
    if (!newOptName.trim()) return alert('옵션명을 입력하십시오.');
    
    addLog('info', `상품 ID ${selectedProduct.productId}에 옵션 "${newOptName}" 생성 중...`);
    try {
      await createProductOption({
        productId: selectedProduct.productId,
        optionName: newOptName.trim(),
        additionalPrice: Number(newOptAddPrice) || 0,
        isPromotion: newOptIsPromotion
      });
      addLog('success', `옵션 생성 완료.`);
      setNewOptName('');
      setNewOptAddPrice('0');
      setNewOptIsPromotion(false);
      setShowAddOptionForm(false);
      loadOptions(selectedProduct.productId);
    } catch (err: any) {
      addLog('error', `옵션 생성 실패: ${err.message}`);
    }
  };

  // 옵션 수정 실행
  const handleUpdateOption = async (optId: number) => {
    if (!selectedProduct) return;
    if (!editOptName.trim()) return alert('옵션명을 입력하십시오.');

    addLog('info', `옵션 ID ${optId} 수정 중...`);
    try {
      await updateProductOption(optId, {
        optionName: editOptName.trim(),
        additionalPrice: Number(editOptAddPrice) || 0,
        isPromotion: editOptIsPromotion
      });
      addLog('success', `옵션 수정 완료.`);
      setEditingOptId(null);
      
      loadOptions(selectedProduct.productId, true);
    } catch (err: any) {
      addLog('error', `옵션 수정 실패: ${err.message}`);
    }
  };

  // 옵션 삭제 실행
  const handleDeleteOption = async (optId: number, optName: string) => {
    if (!selectedProduct) return;
    if (!confirm(`옵션 "${optName}"을 정말 삭제하시겠습니까?\n하위 재고 데이터가 있을 경우 삭제가 실패하거나 문제가 발생할 수 있습니다.`)) return;

    addLog('info', `옵션 ID ${optId} 삭제 중...`);
    try {
      await deleteProductOption(optId);
      addLog('success', `옵션 삭제 완료.`);
      
      if (selectedOption?.productOptionId === optId) {
        setSelectedOption(null);
      }
      
      loadOptions(selectedProduct.productId);
    } catch (err: any) {
      addLog('error', `옵션 삭제 실패: ${err.message}`);
    }
  };

  // 옵션 복구 실행
  const handleRestoreOption = async (optId: number, optName: string) => {
    if (!selectedProduct) return;
    addLog('info', `옵션 "${optName}" 판매 복구 중...`);
    try {
      await restoreProductOption(optId);
      addLog('success', `옵션 복구 완료.`);
      loadOptions(selectedProduct.productId, true);
    } catch (err: any) {
      addLog('error', `옵션 복구 실패: ${err.message}`);
    }
  };

  // 다중 이미지 및 텍스트 설명 렌더러 함수
  const renderProductContent = (content: string | null) => {
    if (!content) return <span className="text-xs text-slate-400 italic">상세 설명이 등록되지 않았습니다.</span>;

    const parts = content.split(',');
    const isImagesList = parts.every(part => {
      const trimmed = part.trim();
      return trimmed.match(/\.(jpeg|jpg|gif|png|webp|svg)$/i);
    });

    if (isImagesList && parts.length > 0) {
      return (
        <div className="space-y-1.5 mt-2">
          <span className="text-[10px] text-emerald-600 font-bold block flex items-center gap-1">
            <FileImage size={12} />
            <span>등록된 상세 이미지 ({parts.length}장)</span>
          </span>
          <div className="flex gap-2 overflow-x-auto p-2 bg-slate-50 border border-slate-100 rounded-xl custom-scrollbar">
            {parts.map((imgName, idx) => {
              const cleanedName = imgName.trim();
              return (
                <div 
                  key={idx} 
                  onMouseEnter={() => setHoveredPreviewFile(cleanedName)}
                  onMouseLeave={() => setHoveredPreviewFile(null)}
                  className="relative group flex-shrink-0 w-20 h-20 rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm transition-all duration-300 hover:scale-105 hover:shadow-md cursor-zoom-in"
                  title={`${cleanedName} - 마우스 호버 시 확대`}
                >
                  <img 
                    src={`/uploads/${cleanedName}`} 
                    alt={`Detail ${idx + 1}`} 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = 'https://placehold.co/150x150?text=No+Image';
                    }}
                  />
                  <div className="absolute top-1 left-1 bg-slate-900/60 backdrop-blur-[1px] text-white text-[8px] font-mono px-1 py-0.5 rounded font-bold">
                    {idx + 1}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="mt-1 bg-slate-50 border border-slate-150 p-2 rounded-xl text-xs text-slate-600 whitespace-pre-wrap max-h-32 overflow-y-auto custom-scrollbar">
        {content}
      </div>
    );
  };

  return (
    <div className="space-y-6 text-slate-800">
      
      {/* 3단 계층 레이아웃 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* 1단: 상품 선택 및 관리 */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[740px]">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <Package size={18} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm sm:text-base">1단계: 상품 관리</h3>
                <p className="text-xs text-slate-400">상품 선택 및 편집을 수행합니다.</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowVendorModal(true)}
                className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg transition-all shadow-sm flex items-center justify-center"
                title="업체(납품사) 마스터 관리"
              >
                <Building2 size={14} className="text-slate-500" />
              </button>
              <button
                onClick={() => {
                  const nextStatus = productFilterStatus === 1 ? -1 : 1;
                  setProductFilterStatus(nextStatus);
                  loadProducts(searchKeyword, nextStatus);
                }}
                className={`p-2 rounded-lg border transition-all flex items-center justify-center shadow-sm ${
                  productFilterStatus === -1 
                    ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100' 
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
                title={productFilterStatus === 1 ? '삭제/중지된 상품 표시' : '삭제된 상품 숨김'}
              >
                {productFilterStatus === -1 ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button
                onClick={openProductCreateModal}
                className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200 rounded-lg transition-all shadow-sm flex items-center justify-center"
                title="신규 상품 등록"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          {/* 검색 바 */}
          <div className="relative mb-3">
            <input
              type="text"
              placeholder="상품명 검색..."
              value={searchKeyword}
              onChange={e => setSearchKeyword(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && loadProducts(searchKeyword)}
              className="w-full border border-slate-200 pl-9 pr-14 py-2 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
            />
            <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
            {searchKeyword && (
              <button
                onClick={() => {
                  setSearchKeyword('');
                  loadProducts('');
                }}
                className="absolute right-12 top-2.5 text-slate-400 hover:text-rose-500 transition-colors"
                title="검색어 지우기"
              >
                <X size={14} />
              </button>
            )}
            <button
              onClick={() => loadProducts(searchKeyword)}
              className="absolute right-2 top-1.5 px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded text-[10px] font-bold text-slate-600 transition-colors"
            >
              검색
            </button>
          </div>

          {/* 리스트 목록 */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            {loadingProducts ? (
              <div className="flex flex-col items-center justify-center h-full py-8 text-slate-400 gap-2">
                <Loader2 className="animate-spin text-indigo-500" size={24} />
                <span className="text-xs font-semibold">상품 목록 조회 중...</span>
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs font-medium space-y-1 flex-1 flex flex-col items-center justify-center">
                <p>조회된 상품이 없습니다.</p>
                {productFilterStatus === 1 && (
                  <button 
                    onClick={() => {
                      setProductFilterStatus(-1);
                      loadProducts(searchKeyword, -1);
                    }}
                    className="text-indigo-600 hover:text-indigo-800 font-bold underline text-[11px]"
                  >
                    삭제/중지된 상품 목록 보기
                  </button>
                )}
              </div>
            ) : (
              products.map(p => {
                const isSelected = selectedProduct?.productId === p.productId;
                const isDeleted = p.status === 'DELETED';
                return (
                  <div
                    key={p.productId}
                    onClick={async () => {
                      setSelectedProduct(p);
                      loadOptions(p.productId);
                      try {
                        const detail = await fetchProductDetail(p.productId);
                        setSelectedProduct(detail);
                      } catch (err) {
                        console.error('상품 상세 동기화 실패', err);
                      }
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer flex justify-between items-center group ${
                      isSelected
                        ? 'bg-indigo-50/70 border-indigo-500/50 shadow-sm ring-1 ring-indigo-500/20'
                        : isDeleted
                          ? 'border-slate-200 bg-slate-100 opacity-60'
                          : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {p.productThumbnail && !brokenImages.includes(p.productId) ? (
                        <img 
                          src={`/uploads/${p.productThumbnail}`} 
                          alt="" 
                          className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-slate-50"
                          onError={() => {
                            setBrokenImages(prev => [...prev, p.productId]);
                          }}
                        />
                      ) : p.productThumbnail ? (
                        <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500" title="이미지 로드 실패">
                          <ImageIcon size={16} />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-300" title="이미지 없음">
                          <ImageIcon size={16} />
                        </div>
                      )}
                      
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`font-bold text-xs sm:text-sm ${isDeleted ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                            {p.productName}
                          </span>
                          {p.productType === 1 && (
                            <span className="px-1 py-0.5 bg-sky-50 border border-sky-100 text-sky-600 rounded text-[9px] font-extrabold leading-none">
                              ❄️냉장
                            </span>
                          )}
                          {p.productType === 2 && (
                            <span className="px-1 py-0.5 bg-blue-50 border border-blue-100 text-blue-600 rounded text-[9px] font-extrabold leading-none">
                              🧊냉동
                            </span>
                          )}
                          {isDeleted && (
                            <span className="px-1.5 py-0.5 bg-slate-200 border border-slate-300 text-slate-500 rounded text-[9px] font-bold">
                              중지됨
                            </span>
                          )}
                        </div>
                        <div className="flex gap-1.5 text-[10px]">
                          <span className="text-indigo-600 font-semibold">{p.productPrice.toLocaleString()}원</span>
                          <span className="text-slate-300">|</span>
                          <span className="text-slate-500 font-medium">{p.categoryName || '카테고리 없음'} </span>
                          <span className="text-slate-300">|</span>
                          <span className={`font-semibold ${p.totalStock <= 0 ? 'text-rose-500' : 'text-emerald-600'}`}>총재고: {(p.totalStock ?? 0).toLocaleString()}개</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <div className="hidden group-hover:flex gap-1 transition-all">
                        {isDeleted ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRestoreProduct(p.productId, p.productName);
                            }}
                            className="p-1 hover:bg-emerald-100 text-slate-400 hover:text-emerald-700 rounded transition-colors"
                            title="판매 복구"
                          >
                            <RotateCcw size={12} />
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openProductEditModal(p);
                              }}
                              className="p-1 hover:bg-amber-100 text-slate-400 hover:text-amber-700 rounded transition-colors"
                              title="상품 수정"
                            >
                              <Edit size={12} />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteProduct(p.productId, p.productName);
                              }}
                              className="p-1 hover:bg-rose-100 text-slate-400 hover:text-rose-700 rounded transition-colors"
                              title="판매 중지(삭제)"
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        )}
                      </div>
                      <ChevronRight size={14} className={isSelected ? 'text-indigo-600' : 'text-slate-400'} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 2단: 옵션 목록 (하위 속성 & CRUD) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-[740px]">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                <Layers size={18} />
              </div>
              <div>
                <h3 className="font-bold text-slate-800 text-sm sm:text-base">2단계: 옵션 관리</h3>
                <p className="text-xs text-slate-400">옵션을 생성, 수정, 삭제 및 선택하십시오.</p>
              </div>
            </div>
            {selectedProduct && (
              <div className="flex gap-1.5 items-center">
                <button
                  onClick={() => {
                    const nextVal = !showDeletedOptions;
                    setShowDeletedOptions(nextVal);
                    loadOptions(selectedProduct.productId, true, nextVal);
                  }}
                  className={`p-2 rounded-lg border transition-all flex items-center justify-center shadow-sm ${
                    showDeletedOptions 
                      ? 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100' 
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                  title={showDeletedOptions ? '삭제된 옵션 표시 중' : '삭제된 옵션 숨김 중'}
                >
                  {showDeletedOptions ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                <button
                  onClick={() => setShowAddOptionForm(!showAddOptionForm)}
                  className={`p-2 border rounded-lg transition-all shadow-sm flex items-center justify-center ${
                    showAddOptionForm
                      ? 'bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-100'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100'
                  }`}
                  title={showAddOptionForm ? '옵션 추가 폼 닫기' : '새 옵션 추가'}
                >
                  {showAddOptionForm ? <X size={14} /> : <Plus size={14} />}
                </button>
              </div>
            )}
          </div>

          {!selectedProduct ? (
            <div className="flex-1 border-2 border-dashed border-slate-100 rounded-2xl flex flex-col items-center justify-center text-slate-400 p-4 text-center">
              <Package size={32} className="text-slate-300 mb-2" />
              <p className="text-xs font-semibold">1단계에서 상품을 먼저 선택하십시오.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0 text-slate-800">
              <div className="bg-indigo-50/30 p-3 rounded-xl border border-indigo-100/50 mb-3 space-y-1.5">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] text-indigo-600 font-bold block">선택한 상품</span>
                    <span className="text-xs font-bold text-slate-700">{selectedProduct.productName}</span>
                  </div>
                  {selectedProduct.productThumbnail && !selectedProductImageBroken ? (
                    <img 
                      src={`/uploads/${selectedProduct.productThumbnail}`} 
                      alt="" 
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 shadow-sm"
                      onError={() => setSelectedProductImageBroken(true)}
                    />
                  ) : selectedProduct.productThumbnail ? (
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500" title="이미지 로드 실패">
                        <ImageIcon size={16} />
                      </div>
                      <span className="text-[8px] text-amber-600 font-bold mt-0.5 leading-none">로드 실패</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-300 border border-slate-200" title="이미지 없음">
                        <ImageIcon size={16} />
                      </div>
                      <span className="text-[8px] text-slate-400 font-medium mt-0.5 leading-none">이미지 없음</span>
                    </div>
                  )}
                </div>
                {renderProductContent(selectedProduct.productContent)}

                {selectedProduct.tags && selectedProduct.tags.length > 0 && (
                  <div 
                    className="flex items-center gap-1 w-full overflow-hidden cursor-help pt-1 border-t border-slate-200/50"
                    title={selectedProduct.tags.map(t => `#${t}`).join(', ')}
                  >
                    <span className="text-[9px] text-indigo-500 font-bold flex-shrink-0 select-none">태그:</span>
                    <div className="flex-1 min-w-0 truncate text-[9px] text-slate-500 font-semibold whitespace-nowrap">
                      {selectedProduct.tags.map(t => `#${t}`).join(' ')}
                    </div>
                  </div>
                )}
              </div>

              {showAddOptionForm && (
                <div className="bg-emerald-50/30 border border-emerald-200/60 p-3 rounded-xl space-y-2 mb-3">
                  <div className="text-[10px] font-bold text-emerald-700 flex justify-between items-center">
                    <span>➕ 새 옵션 정보 입력</span>
                    <button onClick={() => setShowAddOptionForm(false)} className="text-slate-400 hover:text-slate-600">
                      <X size={12} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[8px] text-slate-400 font-bold block">옵션명</label>
                      <input
                        type="text"
                        placeholder="예: 500g"
                        value={newOptName}
                        onChange={e => setNewOptName(e.target.value)}
                        className="w-full border border-slate-200 p-1 rounded text-xs bg-white focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] text-slate-400 font-bold block">추가 금액</label>
                      <input
                        type="number"
                        placeholder="추가금"
                        value={newOptAddPrice}
                        onChange={e => setNewOptAddPrice(e.target.value)}
                        className="w-full border border-slate-200 p-1 rounded text-xs bg-white focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="newIsPromo"
                      checked={newOptIsPromotion}
                      onChange={e => setNewOptIsPromotion(e.target.checked)}
                      className="rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <label htmlFor="newIsPromo" className="text-[10px] text-slate-600 font-semibold cursor-pointer">
                      할인/프로모션 적용 옵션 여부
                    </label>
                  </div>
                  <button
                    onClick={handleCreateOption}
                    className="w-full py-1.5 bg-emerald-600 text-white text-[10px] font-bold rounded hover:bg-emerald-700 transition-colors shadow-sm"
                  >
                    추가 완료
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar mb-4">
                {loadingOptions ? (
                  <div className="flex flex-col items-center justify-center h-full py-8 text-slate-400 gap-2">
                    <Loader2 className="animate-spin text-emerald-500" size={24} />
                    <span className="text-xs font-semibold">옵션 조회 중...</span>
                  </div>
                ) : options.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs font-medium">
                    등록된 상품 옵션이 없습니다.
                  </div>
                ) : (
                  options.map(opt => {
                    const isSelected = selectedOption?.productOptionId === opt.productOptionId;
                    const isEditing = editingOptId === opt.productOptionId;

                    if (isEditing) {
                      return (
                        <div key={opt.productOptionId} className="p-3 rounded-xl border border-amber-300 bg-amber-50/20 space-y-2 text-slate-800">
                          <div className="text-[9px] font-bold text-amber-700">✏️ 옵션 수정 중</div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <input
                                type="text"
                                value={editOptName}
                                onChange={e => setEditOptName(e.target.value)}
                                className="w-full border border-slate-200 p-1 rounded text-[11px] bg-white focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                            <div>
                              <input
                                type="number"
                                value={editOptAddPrice}
                                onChange={e => setEditOptAddPrice(e.target.value)}
                                className="w-full border border-slate-200 p-1 rounded text-[11px] bg-white focus:ring-1 focus:ring-amber-500"
                              />
                            </div>
                          </div>
                          <div className="flex justify-between items-center">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="checkbox"
                                id={`editIsPromo-${opt.productOptionId}`}
                                checked={editOptIsPromotion}
                                onChange={e => setEditOptIsPromotion(e.target.checked)}
                                className="rounded text-amber-600 focus:ring-amber-500"
                              />
                              <label htmlFor={`editIsPromo-${opt.productOptionId}`} className="text-[9px] text-slate-500 font-bold cursor-pointer">
                                프로모션 적용
                              </label>
                            </div>
                            <div className="flex gap-1">
                              <button
                                onClick={() => handleUpdateOption(opt.productOptionId)}
                                className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                              >
                                <Check size={12} />
                              </button>
                              <button
                                onClick={() => setEditingOptId(null)}
                                className="p-1 bg-slate-200 text-slate-600 rounded hover:bg-slate-300"
                              >
                                <X size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={opt.productOptionId}
                        onClick={() => {
                          setSelectedOption(opt);
                        }}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex justify-between items-center group ${
                          isSelected
                            ? 'bg-emerald-50/60 border-emerald-500/50 shadow-sm ring-1 ring-emerald-500/20'
                            : opt.isDeleted
                              ? 'border-slate-200 bg-slate-100 opacity-60'
                              : 'border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`font-bold text-xs sm:text-sm ${opt.isDeleted ? 'text-slate-500 line-through' : 'text-slate-700'}`}>
                              {opt.optionName}
                            </span>
                            <span className="text-[8px] text-slate-400/80 tracking-wider">{opt.skuCode}</span>
                            {opt.isPromotion && (
                              <span className="px-1.5 py-0.5 bg-rose-50 border border-rose-200 text-rose-600 rounded text-[9px] font-bold">
                                프로모션
                              </span>
                            )}
                            {opt.isDeleted && (
                              <span className="px-1.5 py-0.5 bg-rose-100 text-rose-700 rounded text-[9px] font-bold">
                                삭제됨
                              </span>
                            )}
                          </div>
                          <div className="flex gap-1.5 text-[10px] text-slate-400">
                            <span>추가금액: {opt.additionalPrice.toLocaleString()}원</span>
                            <span className="text-slate-300">|</span>
                            <span className={`font-semibold ${opt.optionStock <= 0 ? 'text-rose-500' : 'text-emerald-600'}`}>재고: {opt.optionStock}개</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          {!opt.isDeleted ? (
                            <div className="hidden group-hover:flex gap-1 transition-all">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingOptId(opt.productOptionId);
                                  setEditOptName(opt.optionName);
                                  setEditOptAddPrice(String(opt.additionalPrice));
                                  setEditOptIsPromotion(opt.isPromotion);
                                }}
                                className="p-1 hover:bg-amber-100 text-slate-400 hover:text-amber-700 rounded transition-colors"
                                title="옵션 수정"
                              >
                                <Edit size={12} />
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteOption(opt.productOptionId, opt.optionName);
                                }}
                                className="p-1 hover:bg-rose-100 text-slate-400 hover:text-rose-700 rounded transition-colors"
                                title="옵션 삭제"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={(e) => {
                                  e.stopPropagation();
                                  handleRestoreOption(opt.productOptionId, opt.optionName);
                              }}
                              className="p-1 hover:bg-indigo-100 text-slate-500 hover:text-indigo-700 rounded transition-colors border border-indigo-100 bg-indigo-50/50 shadow-sm"
                              title="삭제된 옵션 판매 복구"
                            >
                              <RotateCcw size={12} />
                            </button>
                          )}
                          <ChevronRight size={14} className={isSelected ? 'text-emerald-600' : 'text-slate-400'} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              {selectedOption && (
                <BatchCreateForm 
                  selectedOption={selectedOption}
                  onSuccess={refreshStockStatus}
                  onCancel={() => setSelectedOption(null)}
                  addLog={addLog}
                />
              )}
            </div>
          )}
        </div>

        {/* 3단: 독립 이관 재고 배치 관리 컬럼 조립 (Features)
            참고: 3단계 재고 배치 목록은 백엔드 위임 페이징 API 및 필터 조건(ACTIVE/INACTIVE)을 적용하여
            InventoryColumn 내에서 batchPage 및 batchTotalPages 상태로 페이지네이션 처리됩니다. */}
        <InventoryColumn 
          selectedProduct={selectedProduct}
          selectedOption={selectedOption}
          options={options}
          refreshStockStatus={refreshStockStatus}
          addLog={addLog}
        />
      </div>

      {/* 하단 모니터링 로그 콘솔 */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-inner font-mono text-[11px] h-[180px] flex flex-col">
        <div className="flex justify-between items-center border-b border-slate-850 pb-2 mb-2 text-slate-450 text-[10px] font-bold tracking-wider">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            INTEGRATED API LOG MONITOR
          </span>
          <button 
            onClick={() => setLogs([])}
            className="text-[9px] text-slate-500 hover:text-slate-300 font-sans border border-slate-800 px-1.5 py-0.5 rounded transition-colors"
          >
            Clear Log
          </button>
        </div>
        <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar">
          {logs.length === 0 ? (
            <div className="text-slate-600 text-center py-4">대기 중... API 통신 이력이 여기에 표시됩니다.</div>
          ) : (
            logs.map(log => (
              <div key={log.id} className="flex gap-2 leading-relaxed">
                <span className="text-slate-505">[{log.time}]</span>
                <span className={`font-bold ${
                  log.type === 'success' ? 'text-emerald-400' :
                  log.type === 'error' ? 'text-rose-400' : 'text-sky-400'
                }`}>
                  [{log.type.toUpperCase()}]
                </span>
                <span className="text-slate-300">{log.message}</span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 신규 업체 등록/삭제 마스터 관리 모달 조립 (Features) */}
      <VendorManagementModal 
        isOpen={showVendorModal}
        onClose={() => setShowVendorModal(false)}
        onRefreshMasterData={loadMasterData}
        addLog={addLog}
      />

      {/* 이미지 고화질 전역 호버 미리보기 팝업 조립 (Features) */}
      {hoveredPreviewFile && (
        <div className="fixed inset-0 bg-slate-900/10 backdrop-blur-[1px] z-[9999] flex items-center justify-center pointer-events-none">
          <div className="bg-white border border-slate-200/80 p-3 rounded-3xl shadow-2xl w-[450px] h-[650px] flex flex-col items-center justify-center bg-white/95">
            <div className="flex-1 w-full overflow-hidden flex items-center justify-center p-2">
              <ImageViewerForPreview file={hoveredPreviewFile} />
            </div>
            <div className="text-[10px] font-bold text-slate-500 mt-1 truncate max-w-sm px-2 pointer-events-none">
              {typeof hoveredPreviewFile === 'string' ? hoveredPreviewFile : hoveredPreviewFile.name}
            </div>
          </div>
        </div>
      )}

      {/* 상품 등록/수정 전용 백그라운드 모달 */}
      {showProductModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg flex flex-col max-h-[90vh]">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
                <Package size={18} className="text-indigo-600" />
                <span>{editingProduct ? '상품 정보 수정' : '신규 상품 등록'}</span>
              </h3>
              <button 
                onClick={() => setShowProductModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-5 flex-1 overflow-y-auto space-y-4 custom-scrollbar text-slate-800 flex flex-col min-h-[300px]">
              {loadingDetail ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-2 py-16 text-slate-400">
                  <Loader2 className="animate-spin text-indigo-500" size={32} />
                  <span className="text-xs font-semibold">상품 상세 정보를 불러오는 중...</span>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">상품명</label>
                      <input
                        type="text"
                        value={prodName}
                        onChange={e => setProdName(e.target.value)}
                        placeholder="상품명 입력"
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">가격 (원)</label>
                      <input
                        type="number"
                        value={prodPrice}
                        onChange={e => setProdPrice(e.target.value)}
                        placeholder="가격 입력"
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">보관 타입</label>
                      <select
                        value={prodType}
                        onChange={e => setProdType(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="1">냉장 (REFRIGERATED)</option>
                        <option value="2">냉동 (FROZEN)</option>
                        <option value="3">상온 (ROOM_TEMP)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">담당 업체 (Vendor)</label>
                      <select
                        value={prodVendorId}
                        onChange={e => setProdVendorId(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="">업체 선택</option>
                        {vendorList.map(v => (
                          <option key={v.vendorId} value={v.vendorId}>{v.vendorName}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">대분류 카테고리</label>
                      <select
                        value={selectedParentCode}
                        onChange={e => {
                          setSelectedParentCode(e.target.value);
                          setSelectedChildCode('');
                        }}
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="">대분류 선택</option>
                        {categoryList.map(c => (
                          <option key={c.categoryCode} value={c.categoryCode}>{c.categoryName}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 font-bold block">중분류 카테고리</label>
                      <select
                        value={selectedChildCode}
                        onChange={e => setSelectedChildCode(e.target.value)}
                        disabled={!selectedParentCode}
                        className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white disabled:bg-slate-100 disabled:text-slate-400 focus:ring-1 focus:ring-indigo-500"
                      >
                        <option value="">중분류 선택 (미지정 가능)</option>
                        {categoryList
                          .find(p => String(p.categoryCode) === selectedParentCode)
                          ?.subCategory?.map((child: any) => (
                            <option key={child.categoryCode} value={child.categoryCode}>{child.categoryName}</option>
                          ))
                        }
                      </select>
                    </div>
                  </div>
                  
                  {/* 태그 검색 입력 영역 */}
                  <div className="space-y-1 relative">
                    <label className="text-xs text-slate-500 font-bold block">태그 설정</label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {prodTags.map((tag, idx) => (
                        <span key={idx} className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 border border-slate-200">
                          {tag}
                          <button 
                            type="button"
                            onClick={() => setProdTags(prodTags.filter((_, i) => i !== idx))} 
                            className="text-slate-400 hover:text-rose-600 font-bold"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                      {prodTags.length === 0 && <span className="text-xs text-slate-400 italic">설정된 태그 없음</span>}
                    </div>
                    <input
                      type="text"
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const t = tagInput.trim();
                          if (t && !prodTags.includes(t)) setProdTags([...prodTags, t]);
                          setTagInput('');
                          setShowTagSuggestions(false);
                        }
                      }}
                      placeholder="태그 입력 후 엔터..."
                      className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white focus:ring-1 focus:ring-indigo-500"
                    />
                    {showTagSuggestions && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-30 max-h-32 overflow-y-auto">
                        {searchedTags.length > 0 ? (
                          searchedTags.map(tagObj => (
                            <div
                              key={tagObj.tagId}
                              onClick={() => {
                                if (!prodTags.includes(tagObj.tagName)) setProdTags([...prodTags, tagObj.tagName]);
                                setTagInput('');
                                setShowTagSuggestions(false);
                              }}
                              className="p-2 text-xs hover:bg-slate-50 cursor-pointer border-b last:border-0 border-slate-100"
                            >
                              {tagObj.tagName}
                            </div>
                          ))
                        ) : tagInput.trim() ? (
                          <div
                            onClick={() => {
                              const t = tagInput.trim();
                              if (t && !prodTags.includes(t)) setProdTags([...prodTags, t]);
                              setTagInput('');
                              setShowTagSuggestions(false);
                            }}
                            className="p-3 text-[11px] text-indigo-600 font-bold hover:bg-indigo-50 cursor-pointer"
                          >
                            일치 결과 없음. "{tagInput.trim()}" 신규 생성
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>

                  {/* 썸네일 파일 업로드 폼 */}
                  <div className="space-y-1">
                    <label className="text-xs text-slate-500 font-bold block">상품 대표 썸네일 이미지</label>
                    <div className="flex items-center gap-4">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={e => setThumbnailFile(e.target.files?.[0] || null)}
                        className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition-all cursor-pointer"
                      />
                      {thumbnailFile ? (
                        <span className="text-[10px] text-indigo-600 font-bold">{thumbnailFile.name} (선택됨)</span>
                      ) : editingProduct?.productThumbnail ? (
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-slate-400">기존:</span>
                          <img 
                            src={`/uploads/${editingProduct.productThumbnail}`} 
                            alt="" 
                            className="w-10 h-10 rounded border border-slate-200 object-cover bg-slate-50"
                          />
                        </div>
                      ) : null}
                    </div>
                  </div>

                  {/* 설명란 다중 이미지 파일 업로드 폼 */}
                  <div className="space-y-2">
                    <label className="text-xs text-slate-500 font-bold block">상품 상세 설명 이미지 목록 (하나씩 추가 및 순서 조작 가능)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const selected = e.target.files?.[0];
                          if (selected) {
                            setDetailImageFiles(prev => [...prev, selected]);
                            e.target.value = '';
                          }
                        }}
                        className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 transition-all cursor-pointer"
                      />
                    </div>
                    
                    {detailImageFiles.length > 0 ? (
                      <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-2">
                        <span className="text-[10px] font-bold text-slate-500 block">설정된 상세 이미지 ({detailImageFiles.length}장) - 💡 이미지 아이콘에 호버 시 미리보기:</span>
                        <div className="flex flex-col gap-1.5 p-1 max-h-48 overflow-y-auto custom-scrollbar">
                          {detailImageFiles.map((file, idx) => (
                            <DetailImagePreviewItem 
                              key={`${file.name}-${idx}`}
                              file={file}
                              index={idx}
                              totalCount={detailImageFiles.length}
                              onMove={moveDetailImage}
                              onRemove={removeDetailImage}
                              onHover={setHoveredPreviewFile}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <label className="text-xs text-slate-400 font-medium block">텍스트 본문 설명 (설명 이미지가 없을 때만 적용됨)</label>
                        <textarea
                          value={prodContent}
                          onChange={e => setProdContent(e.target.value)}
                          placeholder="상세 텍스트 설명 입력..."
                          className="w-full border border-slate-200 p-2 rounded-xl text-xs bg-white h-16 resize-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="p-4 border-t border-slate-100 flex gap-2 bg-slate-50 rounded-b-2xl">
                <button
                  type="submit"
                  disabled={loadingDetail}
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold transition-colors shadow-sm disabled:cursor-not-allowed"
                >
                  {editingProduct ? '수정 저장' : '등록 저장'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors"
                >
                  닫기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
