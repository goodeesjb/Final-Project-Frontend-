import React, { useState, useEffect, useRef } from 'react';
import { updateCategorySortOrders, fetchCategoryList } from '../api/category';
import type { Category } from '../../../types';

export function useCategoryDragDrop(
  categories: Category[],
  setCategories: React.Dispatch<React.SetStateAction<Category[]>>,
  addLog: (type: 'info' | 'success' | 'error', message: string) => void,
  sortActiveFirst: (list: Category[]) => Category[]
) {
  const [draggedItem, setDraggedItem] = useState<Category | null>(null);
  const [draggedParentCode, setDraggedParentCode] = useState<number | null>(null);
  const [dragOverItemCode, setDragOverItemCode] = useState<number | null>(null);
  const [expandedParents, setExpandedParents] = useState<Record<number, boolean>>({});
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(false);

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

  const stopAutoScroll = () => {
    if (scrollRequestRef.current) {
      cancelAnimationFrame(scrollRequestRef.current);
      scrollRequestRef.current = null;
    }
    lastClientYRef.current = null;
    lastTargetCodeRef.current = null;
  };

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

  const startAutoScroll = () => {
    if (scrollRequestRef.current) return;
    
    const scrollLoop = () => {
      if (lastClientYRef.current === null) {
        scrollRequestRef.current = null;
        return;
      }
      
      const clientY = lastClientYRef.current;
      const threshold = 100;
      const viewportHeight = window.innerHeight;
      
      let scrollAmount = 0;
      if (clientY < threshold) {
        const intensity = (threshold - clientY) / threshold;
        scrollAmount = -Math.max(4, intensity * 20);
      } else if (clientY > viewportHeight - threshold) {
        const intensity = (clientY - (viewportHeight - threshold)) / threshold;
        scrollAmount = Math.max(4, intensity * 20);
      }
      
      if (scrollAmount !== 0) {
        window.scrollBy(0, scrollAmount);
        if (lastTargetCodeRef.current !== null && draggedItem !== null) {
          const updatedPageY = lastClientYRef.current + window.scrollY;
          updateHoverIndex(updatedPageY, lastTargetCodeRef.current);
        }
      }
      
      scrollRequestRef.current = requestAnimationFrame(scrollLoop);
    };
    
    scrollRequestRef.current = requestAnimationFrame(scrollLoop);
  };

  const handleDragStart = (e: React.DragEvent, item: Category, parentCode: number | null) => {
    e.stopPropagation();
    isDraggingRef.current = true;
    setDraggedItem(item);
    setDraggedParentCode(parentCode);

    const list = parentCode === null 
      ? categories 
      : categories.find(c => c.categoryCode === parentCode)?.subCategory || [];
    const idx = list.findIndex(c => c.categoryCode === item.categoryCode);
    setDraggedIndex(idx);
    e.dataTransfer.effectAllowed = 'move';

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

  const handleDragOver = (e: React.DragEvent, targetParentCode: number | null, targetCode: number) => {
    e.preventDefault(); 
    e.stopPropagation(); 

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

  const handleDragEnd = () => {
    isDraggingRef.current = false;
    stopAutoScroll();
    
    document.querySelectorAll('[data-category-code]').forEach(el => {
      el.setAttribute('draggable', 'false');
    });

    setDragOverItemCode(null);
    setDraggedItem(null);
    setDraggedParentCode(null);
    setDraggedIndex(null);
    setHoveredIndex(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (draggedItem && draggedIndex !== null && hoveredIndex !== null && draggedIndex !== hoveredIndex) {
      reorderList(draggedParentCode, draggedIndex, hoveredIndex);
    }

    handleDragEnd();
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    addLog('info', '백엔드 카테고리 정렬 일괄 저장 요청 중...');
    try {
      const itemsToUpdate: Array<{ categoryCode: number; sortOrder: number }> = [];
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
        addLog('success', `카테고리 정렬 일괄 저장 성공: ${msg}`);
        setIsDirty(false);
        
        const freshData = await fetchCategoryList();
        const sortedFreshData = sortActiveFirst(freshData);
        setCategories(sortedFreshData);
      } else {
        addLog('info', '일괄 저장할 카테고리 항목이 존재하지 않습니다.');
      }
    } catch (err: any) {
      addLog('error', `카테고리 정렬 일괄 저장 실패: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const getTranslationStyle = (categoryCode: number, parentCode: number | null): React.CSSProperties => {
    if (draggedItem === null || draggedIndex === null || hoveredIndex === null) return {};
    if (draggedParentCode !== parentCode) return {};

    const list = parentCode === null 
      ? categories 
      : categories.find(c => c.categoryCode === parentCode)?.subCategory || [];

    const currentIdx = list.findIndex(c => c.categoryCode === categoryCode);
    if (currentIdx === -1) return {};

    if (currentIdx === draggedIndex) {
      return {
        opacity: 0.35,
        transition: 'opacity 0.2s ease, transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)'
      };
    }

    const itemHeight = parentCode === null ? 78 : 50;

    if (draggedIndex < hoveredIndex) {
      if (currentIdx > draggedIndex && currentIdx <= hoveredIndex) {
        return {
          transform: `translateY(-${itemHeight}px)`,
          transition: 'transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)'
        };
      }
    } else if (draggedIndex > hoveredIndex) {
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

  return {
    draggedItem,
    draggedParentCode,
    dragOverItemCode,
    expandedParents,
    setExpandedParents,
    isSaving,
    isDirty,
    setIsDirty,
    draggedIndex,
    hoveredIndex,
    toggleParent,
    handleExpandAll,
    handleCollapseAll,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDragEnd,
    handleDrop,
    handleSaveAll,
    getTranslationStyle
  };
}
