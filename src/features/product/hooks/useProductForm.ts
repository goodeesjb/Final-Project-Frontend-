import { useState, useEffect } from 'react';
import { fetchProductDetail, createProduct, updateProduct } from '../api/product';
import { searchTags } from '../api/tag';
import type { Product, Category } from '../../../types';



export function useProductForm(
  editingProduct: Product | null,
  categoryList: Category[],
  onClose: () => void,
  onSubmitSuccess: () => void,
  addLog: (type: 'info' | 'success' | 'error', message: string) => void
) {
  const [loadingDetail, setLoadingDetail] = useState(false);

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
  const [existingThumbnail, setExistingThumbnail] = useState<string | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [detailImageFiles, setDetailImageFiles] = useState<File[]>([]);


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

  // 상세 이미지 목록 상태 변경 시, 텍스트 입력 폼(prodContent) 실시간 동기화
  useEffect(() => {
    if (!loadingDetail) {
      setProdContent(detailImageFiles.map(f => f.name).join(','));
    }
  }, [detailImageFiles, loadingDetail]);


  // 수정 대상 상품 상세 데이터 로딩
  useEffect(() => {
    if (!editingProduct) {
      // 신규 등록 폼 초기화
      setProdName('');
      setProdPrice('');
      setProdType('3');
      setProdContent('');
      setSelectedParentCode('');
      setSelectedChildCode('');
      setProdVendorId('');
      setProdTags([]);
      setExistingThumbnail(null);
      setThumbnailFile(null);
      setDetailImageFiles([]);
      return;
    }


    const loadDetail = async () => {
      setLoadingDetail(true);
      try {
        const detail = await fetchProductDetail(editingProduct.productId);
        setProdName(detail.productName);
        setProdPrice(String(detail.productPrice));
        setProdType(String(detail.productType));
        setProdContent(detail.productContent || '');
        const vId = (detail as any).vendorId;
        setProdVendorId(vId ? String(vId) : '');
        setProdTags(detail.tags || []);
        setExistingThumbnail(detail.productThumbnail || null);
        
        // 카테고리 역맵핑 복원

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

        // 가짜 파일 객체(Fake File)로 초고속 상세이미지 목록 복원 (무거운 fetch 배제)
        if (detail.productContent) {
          const parts = detail.productContent.split(',');
          const isImagesList = parts.every(part => part.trim().match(/\.(jpeg|jpg|gif|png|webp|svg)$/i));
          if (isImagesList && parts.length > 0) {
            const fakeFiles = parts.map(name => {
              const trimmed = name.trim();
              return new File([new Blob()], trimmed, { type: 'image/jpeg' });
            });
            setDetailImageFiles(fakeFiles);
          }
        }

        addLog('success', `상품 수정 상세 데이터 로드 완료.`);
      } catch (err: any) {
        addLog('error', `상품 상세 데이터 조회 실패: ${err.message}`);
        onClose();
      } finally {
        setLoadingDetail(false);
      }
    };

    loadDetail();
  }, [editingProduct, categoryList]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return alert('상품명을 입력하십시오.');
    if (!prodPrice.trim()) return alert('가격을 입력하십시오.');

    const finalCatCode = selectedChildCode || selectedParentCode;
    if (!finalCatCode) return alert('카테고리를 선택하십시오.');
    if (!prodVendorId) return alert('업체를 선택하십시오.');

    const finalContent = detailImageFiles.map(f => f.name).join(',');

    const dto = {

      productName: prodName.trim(),
      productPrice: Number(prodPrice),
      productType: Number(prodType),
      productThumbnail: existingThumbnail || '',
      productContent: finalContent,

      categoryCode: finalCatCode ? Number(finalCatCode) : null,
      vendorId: prodVendorId ? Number(prodVendorId) : null,
      tagNames: prodTags,
      optionName: '기본 옵션',
      additionalPrice: 0,
      isPromotion: false
    };

    const newDetailFiles = detailImageFiles.filter(f => f.size > 0);

    setLoadingDetail(true);
    try {
      if (editingProduct) {
        addLog('info', `상품 ID ${editingProduct.productId} 수정 요청 중 (썸네일/상세이미지 포함)...`);
        await updateProduct(
          editingProduct.productId, 
          dto, 
          thumbnailFile || undefined, 
          newDetailFiles.length > 0 ? newDetailFiles : undefined
        );
        addLog('success', `상품 수정 완료.`);
      } else {
        addLog('info', `신규 상품 등록 요청 중 (썸네일/상세이미지 포함)...`);
        await createProduct(
          dto, 
          thumbnailFile || undefined, 
          newDetailFiles.length > 0 ? newDetailFiles : undefined
        );
        addLog('success', `신규 상품 등록 완료 (대표 기본 옵션 자동 생성됨).`);
      }
      
      setThumbnailFile(null);
      setDetailImageFiles([]);
      onSubmitSuccess();
      onClose();
    } catch (err: any) {
      addLog('error', `상품 저장 실패: ${err.message}`);
    } finally {
      setLoadingDetail(false);
    }
  };

  return {
    loadingDetail,
    prodName, setProdName,
    prodPrice, setProdPrice,
    prodType, setProdType,
    prodContent, setProdContent,
    selectedParentCode, setSelectedParentCode,
    selectedChildCode, setSelectedChildCode,
    prodVendorId, setProdVendorId,
    prodTags, setProdTags,
    tagInput, setTagInput,
    searchedTags,
    showTagSuggestions, setShowTagSuggestions,
    existingThumbnail, setExistingThumbnail,
    thumbnailFile, setThumbnailFile,
    detailImageFiles, setDetailImageFiles,
    handleSubmit
  };
}

