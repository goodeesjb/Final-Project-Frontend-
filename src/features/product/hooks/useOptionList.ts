import { useState, useEffect } from 'react';
import { 
  fetchOptionsByProductId, 
  createProductOption, 
  updateProductOption, 
  deleteProductOption, 
  restoreProductOption 
} from '../api/product';
import type { ProductOption } from '../api/product';
import type { Product } from '../../../types';

export function useOptionList(
  selectedProduct: Product | null,
  selectedOption: ProductOption | null,
  setSelectedOption: (opt: ProductOption | null) => void,
  addLog: (type: 'info' | 'success' | 'error', message: string) => void,
  refreshTrigger?: number,
  refreshStockStatus?: () => void
) {
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [optionFilterStatus, setOptionFilterStatus] = useState<1 | -1>(1); // 1: 정상 옵션만, -1: 삭제된 옵션만

  // 등록 모달용 상태
  const [showAddOptionForm, setShowAddOptionForm] = useState(false);
  const [newOptName, setNewOptName] = useState('');
  const [newOptAddPrice, setNewOptAddPrice] = useState('0');
  const [newOptIsPromotion, setNewOptIsPromotion] = useState(false);
  const [newOptSafetyQuantity, setNewOptSafetyQuantity] = useState('0');

  // 수정 모달용 상태
  const [editingOptId, setEditingOptId] = useState<number | null>(null);
  const [editOptName, setEditOptName] = useState('');
  const [editOptAddPrice, setEditOptAddPrice] = useState('0');
  const [editOptIsPromotion, setEditOptIsPromotion] = useState(false);
  const [editOptSafetyQuantity, setEditOptSafetyQuantity] = useState('0');

  const loadOptions = async (productId: number, keepSelection = false, filterStatus = optionFilterStatus) => {
    setLoadingOptions(true);
    if (!keepSelection) {
      setOptions([]);
      setSelectedOption(null);
      setShowAddOptionForm(false);
      setEditingOptId(null);
    }
    const includeDeleted = filterStatus === -1;
    addLog('info', `상품 ID ${productId} 옵션 목록 조회 시작... (필터상태: ${filterStatus === 1 ? '정상옵션만' : '삭제옵션만'})`);
    try {
      let optionList = await fetchOptionsByProductId(productId, includeDeleted);
      if (filterStatus === -1) {
        optionList = optionList.filter(o => o.isDeleted);
      }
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

  // selectedProduct 변경 시 자동으로 옵션 로드
  useEffect(() => {
    if (selectedProduct) {
      // refreshTrigger가 변경되어 호출될 때도 선택이 풀리지 않게 keepSelection을 true로 보정
      loadOptions(selectedProduct.productId, true, optionFilterStatus);
    } else {
      setOptions([]);
      setSelectedOption(null);
      setShowAddOptionForm(false);
      setEditingOptId(null);
    }
  }, [selectedProduct, optionFilterStatus, refreshTrigger]);

  const handleCreateOption = async () => {
    if (!selectedProduct) return;
    if (!newOptName.trim()) return alert('옵션명을 입력하십시오.');
    
    addLog('info', `상품 ID ${selectedProduct.productId}에 옵션 "${newOptName}" 생성 중...`);
    try {
      await createProductOption({
        productId: selectedProduct.productId,
        optionName: newOptName.trim(),
        additionalPrice: Number(newOptAddPrice) || 0,
        isPromotion: newOptIsPromotion,
        safetyQuantity: Number(newOptSafetyQuantity) || 0
      });
      addLog('success', `옵션 생성 완료.`);
      setNewOptName('');
      setNewOptAddPrice('0');
      setNewOptIsPromotion(false);
      setNewOptSafetyQuantity('0');
      setShowAddOptionForm(false);
      loadOptions(selectedProduct.productId);
      refreshStockStatus?.();
    } catch (err: any) {
      addLog('error', `옵션 생성 실패: ${err.message}`);
    }
  };

  const handleUpdateOption = async (optId: number) => {
    if (!selectedProduct) return;
    if (!editOptName.trim()) return alert('옵션명을 입력하십시오.');

    addLog('info', `옵션 ID ${optId} 수정 중...`);
    try {
      await updateProductOption(optId, {
        optionName: editOptName.trim(),
        additionalPrice: Number(editOptAddPrice) || 0,
        isPromotion: editOptIsPromotion,
        safetyQuantity: Number(editOptSafetyQuantity) || 0
      });
      addLog('success', `옵션 수정 완료.`);
      setEditingOptId(null);
      loadOptions(selectedProduct.productId, true);
      refreshStockStatus?.();
    } catch (err: any) {
      addLog('error', `옵션 수정 실패: ${err.message}`);
    }
  };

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
      refreshStockStatus?.();
    } catch (err: any) {
      addLog('error', `옵션 삭제 실패: ${err.message}`);
    }
  };

  const handleRestoreOption = async (optId: number, optName: string) => {
    if (!selectedProduct) return;
    addLog('info', `옵션 "${optName}" 판매 복구 중...`);
    try {
      await restoreProductOption(optId);
      addLog('success', `옵션 복구 완료.`);
      loadOptions(selectedProduct.productId, true);
      refreshStockStatus?.();
    } catch (err: any) {
      addLog('error', `옵션 복구 실패: ${err.message}`);
    }
  };

  return {
    options,
    loadingOptions,
    optionFilterStatus,
    setOptionFilterStatus,
    showAddOptionForm,
    setShowAddOptionForm,
    newOptName,
    setNewOptName,
    newOptAddPrice,
    setNewOptAddPrice,
    newOptIsPromotion,
    setNewOptIsPromotion,
    newOptSafetyQuantity,
    setNewOptSafetyQuantity,
    editingOptId,
    setEditingOptId,
    editOptName,
    setEditOptName,
    editOptAddPrice,
    setEditOptAddPrice,
    editOptIsPromotion,
    setEditOptIsPromotion,
    editOptSafetyQuantity,
    setEditOptSafetyQuantity,
    loadOptions,
    handleCreateOption,
    handleUpdateOption,
    handleDeleteOption,
    handleRestoreOption
  };
}
