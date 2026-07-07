import React, { useState } from 'react';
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
  deleteProductOption
} from '../../features/product/api/product';
import { searchTags } from '../../features/product/api/tag';
import { fetchCategoryList } from '../../features/category/api/category';
import { fetchVendorList } from '../../features/vendor/api/vendor';

export default function ProductPlayground() {
  const [result, setResult] = useState<string>('대기 중...');
  
  // 상품 관련 State
  const [productId, setProductId] = useState<string>('');
  const [productName, setProductName] = useState<string>('');
  const [productPrice, setProductPrice] = useState<string>('');
  const [productType, setProductType] = useState<string>(''); // 기본 빈값 (전체)
  const [productThumbnail] = useState<string>('');
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [productContent, setProductContent] = useState<string>('');
  const [categoryCode, setCategoryCode] = useState<string>('');
  const [vendorId, setVendorId] = useState<string>('');
  const [tagNames, setTagNames] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState<string>('');
  const [searchedTags, setSearchedTags] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const [repOptionName, setRepOptionName] = useState<string>(''); // 대표 옵션명
  const [repAdditionalPrice, setRepAdditionalPrice] = useState<string>('0');
  const [repIsPromotion, setRepIsPromotion] = useState<boolean>(false);
  
  // 상품 옵션 관련 State
  const [optProductId, setOptProductId] = useState<string>('');
  const [optId, setOptId] = useState<string>('');
  const [optName, setOptName] = useState<string>('');
  const [optAdditionalPrice, setOptAdditionalPrice] = useState<string>('0');
  const [optIsPromotion, setOptIsPromotion] = useState<boolean>(false);

  // 카테고리/업체 관련 State
  const [categoryList, setCategoryList] = useState<any[]>([]);
  const [vendorList, setVendorList] = useState<any[]>([]);
  const [selectedParentCode, setSelectedParentCode] = useState<string>('');
  const [selectedChildCode, setSelectedChildCode] = useState<string>('');

  const handleParentCategoryChange = (code: string) => {
    setSelectedParentCode(code);
    setSelectedChildCode('');
    setCategoryCode(code);
  };

  const handleChildCategoryChange = (code: string) => {
    setSelectedChildCode(code);
    if (code) {
      setCategoryCode(code);
    } else {
      setCategoryCode(selectedParentCode); // 중분류 취소 시 대분류로 설정
    }
  };

  React.useEffect(() => {
    const loadInitialData = async () => {
      try {
        const categories = await fetchCategoryList();
        setCategoryList(categories);
        
        const vendors = await fetchVendorList(1); // 활성 업체만 조회
        setVendorList(vendors);
      } catch (err) {
        console.error('초기 데이터 로드 실패', err);
      }
    };
    loadInitialData();
  }, []);

  React.useEffect(() => {
    if (!tagInput.trim()) {
      setSearchedTags([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await searchTags(tagInput.trim(), 8);
        setSearchedTags(data);
        setShowSuggestions(true);
      } catch (err) {
        console.error('태그 검색 실패', err);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [tagInput]);

  const formatOutput = (data: any) => {
    setResult(JSON.stringify(data, null, 2));
  };

  const handleError = (err: any) => {
    setResult(`Error: ${err.message || err}`);
  };

  // 상품 전체 목록/검색 조회
  const handleFetchProducts = async () => {
    setResult('상품 목록 조회 중...');
    try {
      const data = await fetchProductList({
        productName: productName.trim() || undefined,
        productType: productType ? Number(productType) : undefined,
        categoryCode: categoryCode ? Number(categoryCode) : undefined,
        vendorId: vendorId ? Number(vendorId) : undefined,
        size: 20
      });
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  // 상품 상세 조회
  const handleFetchDetail = async () => {
    const idNum = Number(productId);
    if (isNaN(idNum) || idNum <= 0) {
      alert('올바른 상품 ID를 입력하세요.');
      return;
    }
    setResult(`상품 ID ${idNum} 상세 조회 중...`);
    try {
      const data = await fetchProductDetail(idNum);
      formatOutput(data);
      setProductName(data.productName);
      setProductPrice(String(data.productPrice));
      setProductType(String(data.productType || ''));
      setProductContent(data.productContent || '');

      const catCode = (data as any).categoryCode;
      if (catCode) {
        // 1. 대분류인지 확인
        const isParent = categoryList.some(p => p.categoryCode === catCode);
        if (isParent) {
          setSelectedParentCode(String(catCode));
          setSelectedChildCode('');
        } else {
          // 2. 중분류인 경우 부모 대분류 역추적
          const parent = categoryList.find(p => 
            p.subCategory?.some((c: any) => c.categoryCode === catCode)
          );
          if (parent) {
            setSelectedParentCode(String(parent.categoryCode));
            setSelectedChildCode(String(catCode));
          }
        }
        setCategoryCode(String(catCode));
      } else {
        setSelectedParentCode('');
        setSelectedChildCode('');
        setCategoryCode('');
      }

      setVendorId(String((data as any).vendorId || ''));
      setTagNames(data.tags || []);
    } catch (err) {
      handleError(err);
    }
  };

  // 상품 등록
  const handleCreateProduct = async () => {
    if (!productName.trim()) return alert('상품명을 입력하세요.');
    if (!productPrice.trim()) return alert('가격을 입력하세요.');

    setResult('상품 등록 중...');

    const dto = {
      productName,
      productPrice: Number(productPrice),
      productType: productType ? Number(productType) : 3, // 미선택 시 기본 3 (상온)
      productThumbnail,
      productContent,
      categoryCode: categoryCode ? Number(categoryCode) : null,
      vendorId: vendorId ? Number(vendorId) : null,
      tagNames,
      optionName: repOptionName.trim() || '기본 옵션',
      additionalPrice: Number(repAdditionalPrice),
      isPromotion: repIsPromotion
    };

    try {
      const msg = await createProduct(dto, thumbnailFile || undefined);
      formatOutput({ message: msg, dto });
    } catch (err) {
      handleError(err);
    }
  };

  // 상품 수정
  const handleUpdateProduct = async () => {
    const idNum = Number(productId);
    if (isNaN(idNum) || idNum <= 0) return alert('수정할 상품 ID를 입력하세요.');
    if (!productName.trim()) return alert('상품명을 입력하세요.');
    if (!productPrice.trim()) return alert('가격을 입력하세요.');

    setResult(`상품 ID ${idNum} 수정 중...`);

    const dto = {
      productName,
      productPrice: Number(productPrice),
      productType: productType ? Number(productType) : 3, // 미선택 시 기본 3 (상온)
      productThumbnail,
      productContent,
      categoryCode: categoryCode ? Number(categoryCode) : null,
      vendorId: vendorId ? Number(vendorId) : null,
      tagNames,
      optionName: repOptionName.trim() || '기본 옵션',
      additionalPrice: Number(repAdditionalPrice),
      isPromotion: repIsPromotion
    };

    try {
      const msg = await updateProduct(idNum, dto, thumbnailFile || undefined);
      formatOutput({ message: msg, productId: idNum, dto });
    } catch (err) {
      handleError(err);
    }
  };

  // 상품 삭제
  const handleDeleteProduct = async () => {
    const idNum = Number(productId);
    if (isNaN(idNum) || idNum <= 0) return alert('삭제할 상품 ID를 입력하세요.');
    if (!confirm(`정말로 상품 ID ${idNum}번을 삭제하시겠습니까?`)) return;

    setResult(`상품 ID ${idNum} 삭제 중...`);
    try {
      await deleteProduct(idNum);
      formatOutput({ success: true, message: `상품 ID ${idNum} 삭제 완료` });
    } catch (err) {
      handleError(err);
    }
  };

  // 상품 복구
  const handleRestoreProduct = async () => {
    const idNum = Number(productId);
    if (isNaN(idNum) || idNum <= 0) return alert('복구할 상품 ID를 입력하세요.');

    setResult(`상품 ID ${idNum} 복구 중...`);
    try {
      const msg = await restoreProduct(idNum);
      formatOutput({ success: true, message: msg });
    } catch (err) {
      handleError(err);
    }
  };

  // --- 옵션 관련 함수 ---
  
  // 상품별 옵션 목록 조회
  const handleFetchOptions = async () => {
    const idNum = Number(optProductId);
    if (isNaN(idNum) || idNum <= 0) return alert('조회할 상품 ID를 입력하세요.');
    setResult(`상품 ID ${idNum} 옵션 목록 조회 중...`);
    try {
      const data = await fetchOptionsByProductId(idNum);
      formatOutput(data);
    } catch (err) {
      handleError(err);
    }
  };

  // 옵션 등록
  const handleCreateOption = async () => {
    const pIdNum = Number(optProductId);
    if (isNaN(pIdNum) || pIdNum <= 0) return alert('옵션을 등록할 상품 ID를 입력하세요.');
    if (!optName.trim()) return alert('옵션명을 입력하세요.');

    setResult('옵션 등록 중...');
    const dto = {
      productId: pIdNum,
      optionName: optName,
      additionalPrice: Number(optAdditionalPrice),
      isPromotion: optIsPromotion
    };
    try {
      const data = await createProductOption(dto);
      formatOutput(data);
      setOptName('');
      setOptAdditionalPrice('0');
    } catch (err) {
      handleError(err);
    }
  };

  // 옵션 수정
  const handleUpdateOption = async () => {
    const oIdNum = Number(optId);
    if (isNaN(oIdNum) || oIdNum <= 0) return alert('수정할 옵션 ID를 입력하세요.');
    if (!optName.trim()) return alert('옵션명을 입력하세요.');

    setResult(`옵션 ID ${oIdNum} 수정 중...`);
    const dto = {
      optionName: optName,
      additionalPrice: Number(optAdditionalPrice),
      isPromotion: optIsPromotion
    };
    try {
      await updateProductOption(oIdNum, dto);
      formatOutput({ success: true, message: `옵션 ID ${oIdNum} 수정 완료`, dto });
    } catch (err) {
      handleError(err);
    }
  };

  // 옵션 삭제
  const handleDeleteOption = async () => {
    const oIdNum = Number(optId);
    if (isNaN(oIdNum) || oIdNum <= 0) return alert('삭제할 옵션 ID를 입력하세요.');
    if (!confirm(`정말로 옵션 ID ${oIdNum}번을 삭제하시겠습니까?`)) return;

    setResult(`옵션 ID ${oIdNum} 삭제 중...`);
    try {
      await deleteProductOption(oIdNum);
      formatOutput({ success: true, message: `옵션 ID ${oIdNum} 삭제 완료` });
    } catch (err) {
      handleError(err);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-800">🛍️ Product & Option (상품 및 옵션) Playground</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 상품 관리 섹션 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
          <h3 className="font-semibold text-sm text-slate-600 border-b border-slate-100 pb-1.5 font-sans">🛒 상품(Product) 정보 제어</h3>
          
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-400 font-semibold">상품 ID (조회/수정/삭제용)</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  placeholder="ID"
                  className="w-16 border border-slate-200 p-2 rounded-lg text-sm text-center focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
                <button
                  onClick={handleFetchDetail}
                  className="flex-1 bg-slate-700 text-white rounded-lg text-xs hover:bg-slate-800 font-semibold transition-colors"
                >
                  상세 조회
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-400 font-semibold">상품 타입</label>
              <select
                value={productType}
                onChange={(e) => setProductType(e.target.value)}
                className="w-full border border-slate-200 p-2 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="">전체 (선택 안 함)</option>
                <option value="1">1: 냉장 (REFRIGERATED)</option>
                <option value="2">2: 냉동 (FROZEN)</option>
                <option value="3">3: 상온 (ROOM_TEMP)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-400 font-semibold">상품명</label>
              <input
                type="text"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="상품명 입력"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-400 font-semibold">가격</label>
              <input
                type="number"
                value={productPrice}
                onChange={(e) => setProductPrice(e.target.value)}
                placeholder="가격 입력"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            {/* 대분류 카테고리 */}
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-400 font-semibold">대분류 카테고리</label>
              <select
                value={selectedParentCode}
                onChange={(e) => handleParentCategoryChange(e.target.value)}
                className="w-full border border-slate-200 p-2 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
              >
                <option value="">대분류 선택</option>
                {categoryList.map(cat => (
                  <option key={cat.categoryCode} value={cat.categoryCode}>{cat.categoryName}</option>
                ))}
              </select>
            </div>
            
            {/* 중분류 카테고리 */}
            <div className="flex flex-col gap-1">
              <label className="text-xs text-slate-400 font-semibold">중분류 카테고리</label>
              <select
                value={selectedChildCode}
                onChange={(e) => handleChildCategoryChange(e.target.value)}
                disabled={!selectedParentCode}
                className="w-full border border-slate-200 p-2 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:bg-slate-50 disabled:text-slate-400"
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

          {/* 업체(Vendor) 선택기 */}
          <div className="flex flex-col gap-1 pt-1">
            <label className="text-xs text-slate-400 font-semibold">담당 업체 (Vendor)</label>
            <select
              value={vendorId}
              onChange={(e) => setVendorId(e.target.value)}
              className="w-full border border-slate-200 p-2 rounded-lg text-sm bg-white focus:outline-none focus:ring-1 focus:ring-sky-500"
            >
              <option value="">업체 선택</option>
              {vendorList.map(vendor => (
                <option key={vendor.vendorId} value={vendor.vendorId}>{vendor.vendorName}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1 pt-1 relative">
            <label className="text-xs text-slate-400 font-semibold">태그 목록 (검색/직접입력)</label>
            
            {/* 태그 칩 컨테이너 */}
            <div className="flex flex-wrap gap-1 mb-2">
              {tagNames.map((tag, idx) => (
                <span key={idx} className="bg-slate-100 text-slate-800 border border-slate-200 rounded-full px-2.5 py-1 text-xs flex items-center gap-1">
                  {tag}
                  <button
                    type="button"
                    onClick={() => setTagNames(tagNames.filter((_, i) => i !== idx))}
                    className="text-slate-400 hover:text-rose-500 font-bold ml-1 cursor-pointer transition-colors"
                  >
                    ×
                  </button>
                </span>
              ))}
              {tagNames.length === 0 && <span className="text-xs text-slate-400 italic">장착된 태그 없음</span>}
            </div>

            {/* 검색 및 신규 추가 입력창 */}
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const trimmed = tagInput.trim();
                  if (trimmed && !tagNames.includes(trimmed)) {
                    setTagNames([...tagNames, trimmed]);
                  }
                  setTagInput('');
                  setShowSuggestions(false);
                }
              }}
              placeholder="검색어 입력 또는 엔터로 신규 추가"
              className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
            />

            {/* 검색 제안 드롭다운 */}
            {showSuggestions && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg z-20 max-h-48 overflow-y-auto">
                {searchedTags.length > 0 ? (
                  searchedTags.map((tag) => (
                    <div
                      key={tag.tagId}
                      onClick={() => {
                        if (!tagNames.includes(tag.tagName)) {
                          setTagNames([...tagNames, tag.tagName]);
                        }
                        setTagInput('');
                        setShowSuggestions(false);
                      }}
                      className="p-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors border-b last:border-0 border-slate-100"
                    >
                      {tag.tagName}
                    </div>
                  ))
                ) : tagInput.trim() ? (
                  <div
                    onClick={() => {
                      const trimmed = tagInput.trim();
                      if (trimmed && !tagNames.includes(trimmed)) {
                        setTagNames([...tagNames, trimmed]);
                      }
                      setTagInput('');
                      setShowSuggestions(false);
                    }}
                    className="p-3 text-xs text-indigo-600 hover:bg-indigo-50/50 cursor-pointer font-semibold transition-colors flex items-center gap-1.5"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                    <span>일치하는 태그 없음. 클릭/엔터 시 <strong>"{tagInput.trim()}"</strong> 태그 신규 등록</span>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1 pt-1">
            <label className="text-xs text-slate-400 font-semibold">상품 설명</label>
            <textarea
              value={productContent}
              onChange={(e) => setProductContent(e.target.value)}
              placeholder="상품 상세 내용 설명 입력..."
              className="w-full border border-slate-200 p-2 rounded-lg text-sm h-16 resize-none focus:outline-none focus:ring-1 focus:ring-sky-500"
            />
          </div>

          <div className="flex flex-col gap-1 pt-1">
            <label className="text-xs text-slate-400 font-semibold">썸네일 파일 업로드</label>
            <input
              type="file"
              onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
              className="w-full border border-slate-200 p-1.5 rounded-lg text-xs bg-slate-50 focus:outline-none"
            />
          </div>

          {/* 대표 옵션 */}
          <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 space-y-1.5">
            <p className="text-xs font-bold text-slate-500">🐻 대표 옵션 정보 설정</p>
            <div className="grid grid-cols-3 gap-1.5 items-center">
              <input
                type="text"
                value={repOptionName}
                onChange={(e) => setRepOptionName(e.target.value)}
                placeholder="대표 옵션명 (기본값: 기본 옵션)"
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <input
                type="number"
                value={repAdditionalPrice}
                onChange={(e) => setRepAdditionalPrice(e.target.value)}
                placeholder="추가금액"
                className="w-full border border-slate-200 p-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
              <label className="flex items-center gap-1 text-[11px] text-slate-600 select-none pl-1">
                <input
                  type="checkbox"
                  checked={repIsPromotion}
                  onChange={(e) => setRepIsPromotion(e.target.checked)}
                />
                프로모션
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2">
            <button
              onClick={handleFetchProducts}
              className="px-3 py-2 bg-sky-600 text-white rounded-lg text-xs hover:bg-sky-700 transition-colors font-semibold shadow-sm"
            >
              상품 검색/목록
            </button>
            <button
              onClick={handleCreateProduct}
              className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-xs hover:bg-indigo-700 transition-colors font-semibold shadow-sm"
            >
              신규 등록
            </button>
            <button
              onClick={handleUpdateProduct}
              className="px-3 py-2 bg-amber-500 text-white rounded-lg text-xs hover:bg-amber-600 transition-colors font-semibold shadow-sm"
            >
              수정
            </button>
            <button
              onClick={handleDeleteProduct}
              className="px-3 py-2 bg-rose-600 text-white rounded-lg text-xs hover:bg-rose-700 transition-colors font-semibold shadow-sm"
            >
              삭제
            </button>
            <button
              onClick={handleRestoreProduct}
              className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-xs hover:bg-emerald-700 transition-colors font-semibold shadow-sm"
            >
              복구
            </button>
          </div>
        </div>

        {/* 상품 옵션 관리 섹션 */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm flex flex-col justify-between">
          <div className="space-y-3">
            <h3 className="font-semibold text-sm text-slate-600 border-b border-slate-100 pb-1.5">🔑 상품 옵션(Option) 제어</h3>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-400 font-semibold">상품 ID (조회/옵션추가용)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={optProductId}
                    onChange={(e) => setOptProductId(e.target.value)}
                    placeholder="Product ID"
                    className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
                  />
                  <button
                    onClick={handleFetchOptions}
                    className="px-3 bg-slate-700 text-white rounded-lg text-xs hover:bg-slate-800 font-semibold transition-colors"
                  >
                    조회
                  </button>
                </div>
              </div>
              
              <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-400 font-semibold">옵션 ID (수정/삭제용)</label>
                <input
                  type="number"
                  value={optId}
                  onChange={(e) => setOptId(e.target.value)}
                  placeholder="Option ID"
                  className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1 pt-1">
              <label className="text-xs text-slate-400 font-semibold">옵션명</label>
              <input
                type="text"
                value={optName}
                onChange={(e) => setOptName(e.target.value)}
                placeholder="옵션명 입력"
                className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-400 font-semibold">옵션 추가 금액</label>
                <input
                  type="number"
                  value={optAdditionalPrice}
                  onChange={(e) => setOptAdditionalPrice(e.target.value)}
                  placeholder="추가 금액"
                  className="w-full border border-slate-200 p-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
                />
              </div>
              <div className="flex flex-col gap-1 justify-center pt-4 pl-2">
                <label className="flex items-center gap-1.5 text-sm text-slate-600 font-semibold select-none">
                  <input
                     type="checkbox"
                     checked={optIsPromotion}
                     onChange={(e) => setOptIsPromotion(e.target.checked)}
                  />
                  프로모션
                </label>
              </div>
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <button
              onClick={handleCreateOption}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-lg text-xs hover:bg-indigo-700 transition-colors font-semibold shadow-sm"
            >
              옵션 생성
            </button>
            <button
              onClick={handleUpdateOption}
              className="flex-1 py-2.5 bg-amber-500 text-white rounded-lg text-xs hover:bg-amber-600 transition-colors font-semibold shadow-sm"
            >
              옵션 수정
            </button>
            <button
              onClick={handleDeleteOption}
              className="flex-1 py-2.5 bg-rose-600 text-white rounded-lg text-xs hover:bg-rose-700 transition-colors font-semibold shadow-sm"
            >
              옵션 삭제
            </button>
          </div>
        </div>
      </div>

      <div className="bg-slate-900 text-slate-200 p-4 rounded-xl font-mono text-xs overflow-auto max-h-[300px] shadow-inner">
        <p className="text-slate-400 font-bold border-b border-slate-700 pb-1.5 mb-1.5 flex justify-between items-center">
          <span>CONSOLE OUTPUT</span>
          <button 
            onClick={() => setResult('대기 중...')}
            className="text-[10px] text-slate-500 hover:text-slate-300 font-sans border border-slate-700 px-1.5 py-0.5 rounded"
          >
            Clear
          </button>
        </p>
        <pre>{result}</pre>
      </div>
    </div>
  );
}
