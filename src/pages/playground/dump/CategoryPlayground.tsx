import React, { useState, useEffect, useRef } from 'react';
import { 
  fetchCategoryList, 
  updateCategorySortOrders,
  createCategory,
  updateCategory,
  deleteCategory,
  restoreCategory
} from '../../features/category/api/category';
import { 
  Folder, 
  FolderOpen, 
  ChevronRight, 
  ChevronDown, 
  ChevronUp,
  GripVertical, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Info,
  Terminal,
  Pencil,
  Trash2,
  Plus,
  X,
  RotateCcw
} from 'lucide-react';
import type { Category } from '../../types';

export default function CategoryPlayground() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [draggedItem, setDraggedItem] = useState<Category | null>(null);
  const [draggedParentCode, setDraggedParentCode] = useState<number | null>(null);
  const [dragOverItemCode, setDragOverItemCode] = useState<number | null>(null);
  const [expandedParents, setExpandedParents] = useState<Record<number, boolean>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [result, setResult] = useState<string>('대기 중...');
  const [resultStatus, setResultStatus] = useState<'info' | 'success' | 'error' | 'loading'>('info');
  const [isDirty, setIsDirty] = useState<boolean>(false);

  // CRUD 관련 State
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [newCategoryName, setNewCategoryName] = useState<string>('');
  const [newCategoryParentCode, setNewCategoryParentCode] = useState<string>('');

  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [editingCategoryCode, setEditingCategoryCode] = useState<number | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState<string>('');
  const [editingCategoryParentCode, setEditingCategoryParentCode] = useState<string>('');

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // 드래그 시작 시점의 정적 Y 좌표 경계값들을 캐싱하는 Ref
  const coordsRef = useRef<Array<{ index: number; code: number; top: number; bottom: number; height: number; midpoint: number }>>([]);

  // 현재 드래그가 진행 중인지 동기적으로 추적하기 위한 Ref (Grip 마우스 이탈 시 draggable 유실 방지)
  const isDraggingRef = useRef<boolean>(false);

  // 드래그 중 자동 스크롤 제어용 Refs
  const scrollRequestRef = useRef<number | null>(null);
  const lastClientYRef = useRef<number | null>(null);
  const lastTargetCodeRef = useRef<number | null>(null);

  // RAF 루프 내 stale closure를 방지하기 위해 State를 동기화하는 Refs
  const draggedIndexRef = useRef<number | null>(null);
  const hoveredIndexRef = useRef<number | null>(null);
  const draggedParentCodeRef = useRef<number | null>(null);
  const dragOverItemCodeRef = useRef<number | null>(null);

  useEffect(() => { draggedIndexRef.current = draggedIndex; }, [draggedIndex]);
  useEffect(() => { hoveredIndexRef.current = hoveredIndex; }, [hoveredIndex]);
  useEffect(() => { draggedParentCodeRef.current = draggedParentCode; }, [draggedParentCode]);
  useEffect(() => { dragOverItemCodeRef.current = dragOverItemCode; }, [dragOverItemCode]);

  const sortActiveFirst = (list: Category[]): Category[] => {
    return [...list].sort((a, b) => {
      const aActive = a.status !== 'DELETED';
      const bActive = b.status !== 'DELETED';
      if (aActive && !bActive) return -1;
      if (!aActive && bActive) return 1;
      return (a.sortOrder || 0) - (b.sortOrder || 0);
    }).map(item => {
      if (item.subCategory && item.subCategory.length > 0) {
        return {
          ...item,
          subCategory: sortActiveFirst(item.subCategory)
        };
      }
      return item;
    });
  };

  const getTranslationStyle = (categoryCode: number, parentCode: number | null): React.CSSProperties => {
    if (draggedItem === null || draggedIndex === null || hoveredIndex === null) return {};
    if (draggedParentCode !== parentCode) return {};

    const list = parentCode === null 
      ? categories 
      : categories.find(c => c.categoryCode === parentCode)?.subCategory || [];

    const currentIdx = list.findIndex(c => c.categoryCode === categoryCode);
    if (currentIdx === -1) return {};

    // 드래그 중인 원본 요소는 반투명하게 유지
    if (currentIdx === draggedIndex) {
      return {
        opacity: 0.35,
        transition: 'opacity 0.2s ease, transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)'
      };
    }

    const itemHeight = parentCode === null ? 78 : 50; // 노드 높이 규격 (여백 포함)

    // 하향 드래그 (draggedIndex < hoveredIndex)
    if (draggedIndex < hoveredIndex) {
      if (currentIdx > draggedIndex && currentIdx <= hoveredIndex) {
        return {
          transform: `translateY(-${itemHeight}px)`,
          transition: 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)'
        };
      }
    }
    // 상향 드래그 (draggedIndex > hoveredIndex)
    else if (draggedIndex > hoveredIndex) {
      if (currentIdx >= hoveredIndex && currentIdx < draggedIndex) {
        return {
          transform: `translateY(${itemHeight}px)`,
          transition: 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)'
        };
      }
    }

    return {
      transition: 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)'
    };
  };

  const loadCategories = async () => {
    setIsLoading(true);
    setResultStatus('loading');
    setResult('백엔드로부터 카테고리 데이터를 불러오는 중...');
    try {
      const data = await fetchCategoryList();
      const sortedData = sortActiveFirst(data);
      setCategories(sortedData);
      
      // 기본적으로 모든 대분류를 열어둡니다.
      const initialExpanded: Record<number, boolean> = {};
      data.forEach(c => {
        initialExpanded[c.categoryCode] = true;
      });
      setExpandedParents(prev => ({ ...initialExpanded, ...prev }));
      
      setResult('카테고리 데이터를 성공적으로 로드했습니다.');
      setResultStatus('success');
    } catch (err: any) {
      setResult(`로딩 에러: ${err.message}`);
      setResultStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const toggleParent = (code: number) => {
    setExpandedParents(prev => ({ ...prev, [code]: !prev[code] }));
  };

  const handleExpandAll = () => {
    const updated: Record<number, boolean> = {};
    categories.forEach(c => {
      updated[c.categoryCode] = true;
    });
    setExpandedParents(updated);
  };

  const handleCollapseAll = () => {
    setExpandedParents({});
  };

  // 드래그 시작 시점
  const handleDragStart = (e: React.DragEvent, item: Category, parentCode: number | null) => {
    e.stopPropagation(); // 부모 엘리먼트로 드래그 이벤트 버블링 방지
    isDraggingRef.current = true;
    setDraggedItem(item);
    setDraggedParentCode(parentCode);

    const list = parentCode === null 
      ? categories 
      : categories.find(c => c.categoryCode === parentCode)?.subCategory || [];
    const idx = list.findIndex(c => c.categoryCode === item.categoryCode);
    setDraggedIndex(idx);
    e.dataTransfer.effectAllowed = 'move';

    // 드래그가 시작될 때 형제 노드들의 원래 정적 Y 좌표들 측정 및 캐싱
    setTimeout(() => {
      const parentCodeStr = parentCode === null ? 'null' : String(parentCode);
      const elements = document.querySelectorAll(`[data-parent-code="${parentCodeStr}"]`);
      const coords = Array.from(elements).map((el, index) => {
        const rect = el.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const bottom = rect.bottom + window.scrollY;
        return {
          index,
          code: Number(el.getAttribute('data-category-code')),
          top,
          bottom,
          height: bottom - top,
          midpoint: (top + bottom) / 2
        };
      });
      coordsRef.current = coords;
    }, 0);
  };

  // 드래그 중 실시간 재배치 유틸 함수
  const reorderList = (parentCode: number | null, fromIdx: number, toIdx: number) => {
    if (parentCode === null) {
      const updated = [...categories];
      const [moved] = updated.splice(fromIdx, 1);
      updated.splice(toIdx, 0, moved);
      const reordered = updated.map((c, i) => ({ ...c, sortOrder: i + 1 }));
      setCategories(reordered);
      setIsDirty(true);
    } else {
      const updated = categories.map(parent => {
        if (parent.categoryCode === parentCode) {
          const subList = [...(parent.subCategory || [])];
          const [moved] = subList.splice(fromIdx, 1);
          subList.splice(toIdx, 0, moved);
          const reorderedSub = subList.map((c, i) => ({ ...c, sortOrder: i + 1 }));
          return { ...parent, subCategory: reorderedSub };
        }
        return parent;
      });
      setCategories(updated);
      setIsDirty(true);
    }
  };

  // 드래그 중 자동 스크롤 정지
  const stopAutoScroll = () => {
    if (scrollRequestRef.current) {
      cancelAnimationFrame(scrollRequestRef.current);
      scrollRequestRef.current = null;
    }
    lastClientYRef.current = null;
    lastTargetCodeRef.current = null;
  };

  // 호버된 위치 순서 실시간 재계산 유틸 함수
  const updateHoverIndex = (mouseY: number, targetCode: number) => {
    const coords = coordsRef.current;
    const curDraggedIndex = draggedIndexRef.current;
    const curHoveredIndex = hoveredIndexRef.current;
    
    if (!coords || coords.length === 0 || curDraggedIndex === null) return;
    
    let computedHoverIdx = curHoveredIndex !== null ? curHoveredIndex : curDraggedIndex;

    for (let i = 0; i < coords.length; i++) {
      const coord = coords[i];
      if (i === curDraggedIndex) continue;

      const thresholdDown = coord.top + coord.height * 0.75;
      const thresholdUp = coord.top + coord.height * 0.25;

      if (curDraggedIndex < i) {
        if (mouseY > thresholdDown) {
          computedHoverIdx = Math.max(computedHoverIdx, i);
        } else if (mouseY < thresholdUp && computedHoverIdx === i) {
          computedHoverIdx = i - 1;
        }
      } else {
        if (mouseY < thresholdUp) {
          computedHoverIdx = Math.min(computedHoverIdx, i);
        } else if (mouseY > thresholdDown && computedHoverIdx === i) {
          computedHoverIdx = i + 1;
        }
      }
    }

    if (curHoveredIndex !== computedHoverIdx) {
      setHoveredIndex(computedHoverIdx);
    }
    if (dragOverItemCodeRef.current !== targetCode) {
      setDragOverItemCode(targetCode);
    }
  };

  // 드래그 중 자동 스크롤 시작
  const startAutoScroll = () => {
    if (scrollRequestRef.current) return;
    
    const scrollLoop = () => {
      if (lastClientYRef.current === null) {
        scrollRequestRef.current = null;
        return;
      }
      
      const clientY = lastClientYRef.current;
      const threshold = 100; // 화면 가장자리 100px 범위
      const viewportHeight = window.innerHeight;
      
      let scrollAmount = 0;
      if (clientY < threshold) {
        // 상단 근접 -> 위로 스크롤
        const intensity = (threshold - clientY) / threshold;
        scrollAmount = -Math.max(4, intensity * 20); // 최소 4px, 최대 20px 속도
      } else if (clientY > viewportHeight - threshold) {
        // 하단 근접 -> 아래로 스크롤
        const intensity = (clientY - (viewportHeight - threshold)) / threshold;
        scrollAmount = Math.max(4, intensity * 20);
      }
      
      if (scrollAmount !== 0) {
        window.scrollBy(0, scrollAmount);
        
        // 스크롤 이동에 맞춰 마우스 절대 좌표(pageY)를 갱신 및 재조정 계산
        if (lastTargetCodeRef.current !== null && draggedItem !== null) {
          const updatedPageY = lastClientYRef.current + window.scrollY;
          updateHoverIndex(updatedPageY, lastTargetCodeRef.current);
        }
      }
      
      scrollRequestRef.current = requestAnimationFrame(scrollLoop);
    };
    
    scrollRequestRef.current = requestAnimationFrame(scrollLoop);
  };

  // 드래그 가능 구역 진입 시 (형제 노드만 통과하도록 제약)
  const handleDragOver = (e: React.DragEvent, targetParentCode: number | null, targetCode: number) => {
    // 🚫 아이콘이 뜨는 영역을 완벽히 없애기 위해 무조건 드롭 동작 허용 처리
    e.preventDefault(); 
    e.stopPropagation(); 

    // 마우스 좌표 및 타겟 갱신
    lastClientYRef.current = e.clientY;
    lastTargetCodeRef.current = targetCode;
    startAutoScroll();

    if (draggedParentCode === targetParentCode && draggedItem !== null && draggedIndex !== null) {
      updateHoverIndex(e.pageY, targetCode);
    }
  };

  const handleDragLeave = () => {
    setDragOverItemCode(null);
    setHoveredIndex(null);
  };

  // 드래그 종료 핸들러 (드롭 여부 관계없이 상태 청소 및 자동 스크롤 종료)
  const handleDragEnd = () => {
    isDraggingRef.current = false;
    stopAutoScroll();
    
    // DOM에서 모든 카테고리 엘리먼트의 draggable 속성을 false로 초기화하여 다음 드래그 대기
    document.querySelectorAll('[data-category-code]').forEach(el => {
      el.setAttribute('draggable', 'false');
    });

    setDragOverItemCode(null);
    setDraggedItem(null);
    setDraggedParentCode(null);
    setDraggedIndex(null);
    setHoveredIndex(null);
  };

  // 드롭 및 순서 재배치 핸들러
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation(); // 부모 엘리먼트로 드롭 이벤트 버블링 방지
    
    if (draggedItem && draggedIndex !== null && hoveredIndex !== null && draggedIndex !== hoveredIndex) {
      reorderList(draggedParentCode, draggedIndex, hoveredIndex);
    }

    handleDragEnd();
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    setResultStatus('loading');
    setResult('백엔드 정렬 일괄 저장 중...');
    try {
      const itemsToUpdate: Array<{ categoryCode: number; sortOrder: number }> = [];
      
      // 대분류 및 중분류 전체 순서 수집
      categories.forEach((parent, parentIdx) => {
        itemsToUpdate.push({
          categoryCode: parent.categoryCode,
          sortOrder: parentIdx + 1
        });
        
        if (parent.subCategory) {
          parent.subCategory.forEach((child, childIdx) => {
            itemsToUpdate.push({
              categoryCode: child.categoryCode,
              sortOrder: childIdx + 1
            });
          });
        }
      });

      if (itemsToUpdate.length > 0) {
        const msg = await updateCategorySortOrders(itemsToUpdate);
        setResult(`성공: ${msg}\n저장된 정렬 데이터:\n${JSON.stringify(itemsToUpdate, null, 2)}`);
        setResultStatus('success');
        setIsDirty(false);
        
        // 최신 DB 데이터 정렬 반영 재조회
        const freshData = await fetchCategoryList();
        const sortedFreshData = sortActiveFirst(freshData);
        setCategories(sortedFreshData);
      } else {
        setResult('정렬할 항목이 존재하지 않습니다.');
        setResultStatus('info');
      }
    } catch (err: any) {
      setResult(`정렬 저장 실패: ${err.message}`);
      setResultStatus('error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreate = async () => {
    if (!newCategoryName.trim()) {
      setResult('카테고리 이름을 입력해주세요.');
      setResultStatus('error');
      return;
    }
    setIsLoading(true);
    setResultStatus('loading');
    setResult('카테고리를 추가하는 중...');
    try {
      const parentCode = newCategoryParentCode.trim() ? Number(newCategoryParentCode) : null;
      const msg = await createCategory({
        categoryName: newCategoryName.trim(),
        parentCode: parentCode
      });
      setResult(`성공: ${msg}`);
      setResultStatus('success');
      setShowCreateModal(false);
      setNewCategoryName('');
      setNewCategoryParentCode('');
      await loadCategories();
    } catch (err: any) {
      setResult(`추가 실패: ${err.message}`);
      setResultStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditOpen = (category: Category) => {
    setEditingCategoryCode(category.categoryCode);
    setEditingCategoryName(category.categoryName);
    setEditingCategoryParentCode(category.parentCode !== null && category.parentCode !== undefined ? String(category.parentCode) : '');
    setShowEditModal(true);
  };

  const handleUpdate = async () => {
    if (editingCategoryCode === null) return;
    if (!editingCategoryName.trim()) {
      setResult('카테고리 이름을 입력해주세요.');
      setResultStatus('error');
      return;
    }
    setIsLoading(true);
    setResultStatus('loading');
    setResult('카테고리를 수정하는 중...');
    try {
      const parentCode = editingCategoryParentCode.trim() ? Number(editingCategoryParentCode) : null;
      const msg = await updateCategory(editingCategoryCode, {
        categoryName: editingCategoryName.trim(),
        parentCode: parentCode
      });
      setResult(`성공: ${msg}`);
      setResultStatus('success');
      setShowEditModal(false);
      setEditingCategoryCode(null);
      setEditingCategoryName('');
      setEditingCategoryParentCode('');
      await loadCategories();
    } catch (err: any) {
      setResult(`수정 실패: ${err.message}`);
      setResultStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (categoryCode: number) => {
    if (!window.confirm('정말 이 카테고리를 삭제(비활성화)하시겠습니까?')) return;
    setIsLoading(true);
    setResultStatus('loading');
    setResult('카테고리를 삭제하는 중...');
    try {
      await deleteCategory(categoryCode);
      setResult('성공: 카테고리가 삭제되었습니다.');
      setResultStatus('success');
      await loadCategories();
    } catch (err: any) {
      setResult(`삭제 실패: ${err.message}`);
      setResultStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestore = async (categoryCode: number) => {
    if (!window.confirm('정말 이 카테고리를 복구(활성화)하시겠습니까?')) return;
    setIsLoading(true);
    setResultStatus('loading');
    setResult('카테고리를 복구하는 중...');
    try {
      const msg = await restoreCategory(categoryCode);
      setResult(`성공: ${msg}`);
      setResultStatus('success');
      await loadCategories();
    } catch (err: any) {
      setResult(`복구 실패: ${err.message}`);
      setResultStatus('error');
    } finally {
      setIsLoading(false);
    }
  };

  // 결과 박스 색상 지정
  const getStatusStyles = () => {
    switch (resultStatus) {
      case 'success':
        return {
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
          icon: <CheckCircle2 className="text-emerald-500" size={20} />
        };
      case 'error':
        return {
          bg: 'bg-rose-50 border-rose-200 text-rose-800',
          icon: <AlertCircle className="text-rose-500" size={20} />
        };
      case 'loading':
        return {
          bg: 'bg-indigo-50 border-indigo-200 text-indigo-800',
          icon: <RefreshCw className="animate-spin text-indigo-500" size={20} />
        };
      default:
        return {
          bg: 'bg-slate-50 border-slate-200 text-slate-800',
          icon: <Info className="text-slate-500" size={20} />
        };
    }
  };

  const statusStyle = getStatusStyles();

  return (
    <div className="p-6 max-w-5xl mx-auto bg-slate-50/50 rounded-2xl border border-slate-100 shadow-sm">
      {/* 상단 헤더 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-slate-800 tracking-tight">쇼핑몰 카테고리 정렬 관리</h2>
            {isDirty && (
              <span className="px-2 py-0.5 text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 rounded-full animate-pulse">
                ⚠️ 변경사항 저장 필요
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">
            HTML5 Drag & Drop API를 활용한 대분류/중분류 노출 순서 관리 화면 (동일 계층 내 정렬 가능)
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isDirty && (
            <button
              onClick={handleSaveAll}
              disabled={isLoading || isSaving}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
            >
              순서 저장 (적용)
            </button>
          )}
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold active:scale-95 transition-all shadow-sm cursor-pointer"
          >
            <Plus size={16} />
            카테고리 추가
          </button>
          <button
            onClick={handleExpandAll}
            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-sm cursor-pointer"
          >
            <ChevronDown size={16} />
            전체 펼치기
          </button>
          <button
            onClick={handleCollapseAll}
            className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 active:scale-95 transition-all shadow-sm cursor-pointer"
          >
            <ChevronUp size={16} />
            전체 접기
          </button>
          <button
            onClick={loadCategories}
            disabled={isLoading || isSaving}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
            새로고침
          </button>
        </div>
      </div>

      {/* 안내 및 결과 패널 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* 가이드 */}
        <div className="lg:col-span-7 bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 mb-3 flex items-center gap-2">
              <Info size={16} className="text-indigo-500" />
              정렬 변경 가이드
            </h3>
            <ul className="text-xs text-slate-600 space-y-2 leading-relaxed">
              <li className="flex items-start gap-1.5">
                <span className="text-indigo-500 font-bold">•</span>
                <span>각 카테고리 좌측의 <strong>그립 아이콘(⋮⋮)</strong> 영역을 드래그하여 순서를 변경할 수 있습니다.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-indigo-500 font-bold">•</span>
                <span><strong>대분류</strong>는 대분류끼리만, <strong>중분류</strong>는 동일한 대분류 내 중분류끼리만 순서 교환이 가능합니다.</span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="text-indigo-500 font-bold">•</span>
                <span>순서 조정을 마치면 즉시 변경 사항이 DB에 저장되고 최신 정렬로 자동 조회됩니다.</span>
              </li>
            </ul>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 bg-indigo-500 rounded-full animate-pulse"></span>
            <span className="text-xs text-slate-500 font-medium">실시간 API 통신 활성화 상태</span>
          </div>
        </div>

        {/* 상태/결과 콘솔 */}
        <div className="lg:col-span-5 flex flex-col h-full">
          <div className={`flex items-start gap-3 p-4 rounded-xl border ${statusStyle.bg} shadow-xs mb-3 flex-1`}>
            <div className="mt-0.5">{statusStyle.icon}</div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold mb-1">처리 결과</h4>
              <p className="text-xs font-medium opacity-90 break-words whitespace-pre-line">{result.split('\n')[0]}</p>
            </div>
          </div>
          
          {/* 터미널 상세 콘솔 */}
          <div className="bg-slate-950 text-slate-300 p-3 rounded-xl border border-slate-800 font-mono text-[11px] h-28 overflow-y-auto flex flex-col shadow-inner">
            <div className="flex items-center gap-1.5 text-slate-505 border-b border-slate-800 pb-1.5 mb-1.5">
              <Terminal size={12} />
              <span>Console Log</span>
            </div>
            <pre className="flex-1 whitespace-pre-wrap">{result}</pre>
          </div>
        </div>
      </div>

      {/* 카테고리 트리 */}
      {isLoading && categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white border border-slate-200 rounded-xl shadow-xs">
          <RefreshCw className="animate-spin text-indigo-500 mb-3" size={32} />
          <p className="text-slate-500 text-sm font-medium">카테고리를 불러오는 중입니다...</p>
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-20 bg-white border border-slate-200 rounded-xl shadow-xs">
          <AlertCircle className="text-slate-400 mx-auto mb-3" size={36} />
          <p className="text-slate-500 text-sm font-medium">조회된 카테고리가 없습니다.</p>
        </div>
      ) : (
        <div className="space-y-4" onDragOver={(e) => e.preventDefault()}>
          {categories.map((parent) => {
            const isExpanded = expandedParents[parent.categoryCode];
            const isInactive = parent.status === 'DELETED';
            const isDragOver = dragOverItemCode === parent.categoryCode;
            
            return (
              <div 
                key={parent.categoryCode} 
                data-parent-code="null"
                data-category-code={parent.categoryCode}
                draggable={false}
                onDragStart={(e) => handleDragStart(e, parent, null)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => handleDragOver(e, null, parent.categoryCode)}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className="py-2"
              >
                {/* 실질적 비주얼 카드 (번역 및 디자인 적용) */}
                <div
                  className={`rounded-xl border shadow-xs transition-all duration-200 ${
                    isInactive 
                      ? 'opacity-65 grayscale bg-slate-100 border-slate-200/80 shadow-none' 
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  } ${
                    isDragOver 
                      ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/10' 
                      : ''
                  }`}
                  style={getTranslationStyle(parent.categoryCode, null)}
                >
                {/* 대분류 헤더 */}
                <div className="flex items-center justify-between p-4 border-b border-slate-100 hover:bg-slate-50/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <button 
                       type="button"
                       className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                       onClick={() => toggleParent(parent.categoryCode)}
                     >
                       {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                     </button>
                     
                     {!isInactive ? (
                       <div 
                         className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-indigo-500 p-1 transition-colors" 
                         title="드래그하여 순서 변경"
                         data-grip-handle="true"
                         onMouseDown={(e) => {
                           const wrapper = (e.currentTarget as HTMLElement).closest('[data-category-code]');
                           if (wrapper) wrapper.setAttribute('draggable', 'true');
                         }}
                         onMouseUp={(e) => {
                           const wrapper = (e.currentTarget as HTMLElement).closest('[data-category-code]');
                           if (wrapper && !isDraggingRef.current) wrapper.setAttribute('draggable', 'false');
                         }}
                       >
                         <GripVertical size={16} />
                       </div>
                     ) : (
                       <div className="w-6" />
                     )}
                     
                     <div className="flex items-center gap-2">
                       <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
                         <Folder size={16} />
                       </span>
                       <span className={`font-semibold ${isInactive ? 'line-through text-slate-400' : 'text-slate-700'}`}>{parent.categoryName}</span>
                       <span className="text-xs text-slate-400 font-mono">({parent.categoryCode})</span>
                       {isInactive && (
                         <span className="px-2 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-600 border border-rose-100 rounded-md">
                           비활성
                         </span>
                       )}
                     </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditOpen(parent);
                      }}
                      className="p-1.5 hover:bg-slate-100 rounded-md text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                      title="수정"
                    >
                      <Pencil size={16} />
                    </button>
                    {isInactive ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRestore(parent.categoryCode);
                        }}
                        className="p-1.5 hover:bg-slate-100 rounded-md text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer"
                        title="복구"
                      >
                        <RotateCcw size={16} />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(parent.categoryCode);
                        }}
                        className="p-1.5 hover:bg-slate-100 rounded-md text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                        title="삭제"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                    {parent.subCategory && parent.subCategory.length > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700">
                        하위 {parent.subCategory.length}개
                      </span>
                    )}
                  </div>
                </div>
                
                {/* 중분류 리스트 */}
                {isExpanded && (
                  <div className="p-4 bg-slate-50/30 rounded-b-xl border-t border-slate-50">
                    {parent.subCategory && parent.subCategory.length > 0 ? (
                      <div className="space-y-2 pl-4 border-l border-slate-200" onDragOver={(e) => e.preventDefault()}>
                        {parent.subCategory.map((child) => {
                          const isChildDragOver = dragOverItemCode === child.categoryCode;
                          const isChildInactive = child.status === 'DELETED';
                          return (
                             <div
                               key={child.categoryCode}
                               data-parent-code={parent.categoryCode}
                               data-category-code={child.categoryCode}
                               draggable={false}
                               onDragStart={(e) => handleDragStart(e, child, parent.categoryCode)}
                               onDragEnd={handleDragEnd}
                               onDragOver={(e) => handleDragOver(e, parent.categoryCode, child.categoryCode)}
                               onDragLeave={handleDragLeave}
                               onDrop={handleDrop}
                               className="py-1"
                             >
                               {/* 실질적 비주얼 행 (번역 및 디자인 적용) */}
                               <div
                                 className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-200 ${
                                   isChildInactive 
                                     ? 'opacity-65 grayscale bg-slate-100 border-slate-200/80' 
                                     : 'bg-white border-slate-100 hover:border-slate-200 hover:shadow-xs'
                                 } ${
                                   isChildDragOver 
                                     ? 'border-indigo-500 ring-2 ring-indigo-500/20 bg-indigo-50/10' 
                                     : ''
                                 }`}
                                 style={getTranslationStyle(child.categoryCode, parent.categoryCode)}
                               >
                               <div className="flex items-center gap-3">
                                 {!isChildInactive ? (
                                   <div 
                                     className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-indigo-500 p-1 transition-colors" 
                                     title="드래그하여 순서 변경"
                                     data-grip-handle="true"
                                     onMouseDown={(e) => {
                                       const wrapper = (e.currentTarget as HTMLElement).closest('[data-category-code]');
                                       if (wrapper) wrapper.setAttribute('draggable', 'true');
                                     }}
                                     onMouseUp={(e) => {
                                       const wrapper = (e.currentTarget as HTMLElement).closest('[data-category-code]');
                                       if (wrapper && !isDraggingRef.current) wrapper.setAttribute('draggable', 'false');
                                     }}
                                   >
                                     <GripVertical size={14} />
                                   </div>
                                 ) : (
                                   <div className="w-5" />
                                 )}
                                 
                                 <div className="flex items-center gap-2">
                                   <span className="p-1 rounded bg-slate-100 text-slate-500">
                                     <FolderOpen size={14} />
                                   </span>
                                   <span className={`text-sm font-medium ${isChildInactive ? 'line-through text-slate-400' : 'text-slate-600'}`}>{child.categoryName}</span>
                                   <span className="text-xs text-slate-400 font-mono">({child.categoryCode})</span>
                                   {isChildInactive && (
                                     <span className="px-2 py-0.5 text-[10px] font-semibold bg-rose-50 text-rose-600 border border-rose-100 rounded-md">
                                       비활성
                                     </span>
                                   )}
                                 </div>
                               </div>
                               
                               <div className="flex items-center gap-2">
                                 <button
                                   type="button"
                                   onClick={(e) => {
                                     e.stopPropagation();
                                     handleEditOpen(child);
                                   }}
                                   className="p-1.5 hover:bg-slate-100 rounded-md text-slate-400 hover:text-indigo-600 transition-colors cursor-pointer"
                                   title="수정"
                                 >
                                   <Pencil size={14} />
                                 </button>
                                 {isChildInactive ? (
                                   !isInactive ? (
                                     <button
                                       type="button"
                                       onClick={(e) => {
                                         e.stopPropagation();
                                         handleRestore(child.categoryCode);
                                       }}
                                       className="p-1.5 hover:bg-slate-100 rounded-md text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer"
                                       title="복구"
                                     >
                                       <RotateCcw size={14} />
                                     </button>
                                   ) : null
                                 ) : (
                                   <button
                                     type="button"
                                     onClick={(e) => {
                                       e.stopPropagation();
                                       handleDelete(child.categoryCode);
                                     }}
                                     className="p-1.5 hover:bg-slate-100 rounded-md text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                     title="삭제"
                                   >
                                     <Trash2 size={14} />
                                   </button>
                                 )}
                               </div>
                             </div>
                           </div>
                         );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-6 text-sm text-slate-400">
                        하위 카테고리가 존재하지 않습니다.
                      </div>
                    )}
                  </div>
                )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 추가 모달 */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800">새 카테고리 추가</h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  카테고리명
                </label>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="카테고리명을 입력하세요"
                  className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  상위 카테고리
                </label>
                <select
                  value={newCategoryParentCode}
                  onChange={(e) => setNewCategoryParentCode(e.target.value)}
                  className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                >
                  <option value="">대분류로 등록 (상위 없음)</option>
                  {categories.map((parent) => (
                    <option key={parent.categoryCode} value={parent.categoryCode}>
                      {parent.categoryName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 p-5 bg-slate-50 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowCreateModal(false);
                  setNewCategoryName('');
                  setNewCategoryParentCode('');
                }}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleCreate}
                className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                추가하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 수정 모달 */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800">카테고리 수정</h3>
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingCategoryCode(null);
                  setEditingCategoryName('');
                  setEditingCategoryParentCode('');
                }}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  카테고리명
                </label>
                <input
                  type="text"
                  value={editingCategoryName}
                  onChange={(e) => setEditingCategoryName(e.target.value)}
                  placeholder="카테고리명을 입력하세요"
                  className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  상위 카테고리
                </label>
                {categories.some((parent) => parent.categoryCode === editingCategoryCode) ? (
                  <div className="text-sm font-medium text-slate-400 bg-slate-50 border border-slate-150 px-4 py-2 rounded-lg">
                    대분류 (변경 불가)
                  </div>
                ) : (
                  <select
                    value={editingCategoryParentCode}
                    onChange={(e) => setEditingCategoryParentCode(e.target.value)}
                    className="w-full px-4 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-slate-800"
                  >
                    {categories
                      .filter((parent) => parent.categoryCode !== editingCategoryCode)
                      .map((parent) => (
                        <option key={parent.categoryCode} value={parent.categoryCode}>
                          {parent.categoryName}
                        </option>
                      ))}
                  </select>
                )}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 p-5 bg-slate-50 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowEditModal(false);
                  setEditingCategoryCode(null);
                  setEditingCategoryName('');
                  setEditingCategoryParentCode('');
                }}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleUpdate}
                className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                수정 완료
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
