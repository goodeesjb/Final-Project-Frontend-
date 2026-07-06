import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  X, 
  Loader2, 
  Trash2, 
  Plus, 
  Eye, 
  EyeOff, 
  Pencil, 
  RotateCcw 
} from 'lucide-react';
import { 
  fetchVendorList, 
  createVendor, 
  updateVendor, 
  deleteVendor, 
  restoreVendor 
} from '../api/vendor';
import type { Vendor } from '../../../types';
import { Tooltip } from '../../../components/ui/tooltip';

interface VendorManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRefreshMasterData?: () => void;
  addLog?: (type: 'info' | 'success' | 'error' | 'warning', message: string) => void;
}

export const VendorManagementModal: React.FC<VendorManagementModalProps> = ({
  isOpen,
  onClose,
  onRefreshMasterData,
  addLog,
}) => {
  // 등록 & 수정용 상태 폼
  const [regVendorName, setRegVendorName] = useState('');
  const [regVendorCode, setRegVendorCode] = useState('');
  const [regVendorTel, setRegVendorTel] = useState('');
  
  // 편집(수정) 대상 업체 상태
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  
  // 하단 등록 폼 드로워 활성화 여부
  const [showAddForm, setShowAddForm] = useState(false);
  
  // 필터 토글 상태 (1: 활성 업체, -1: 삭제된 업체)
  const [vendorFilterStatus, setVendorFilterStatus] = useState<number>(1);
  
  const [vendorModalList, setVendorModalList] = useState<Vendor[]>([]);
  const [loadingVendors, setLoadingVendors] = useState(false);

  const logHelper = (type: 'info' | 'success' | 'error' | 'warning', message: string) => {
    if (addLog) {
      addLog(type, message);
    } else {
      console.log(`[${type.toUpperCase()}] ${message}`);
    }
  };

  // 업체 목록 로드
  const loadVendorModalList = async (status: number) => {
    setLoadingVendors(true);
    try {
      const data = await fetchVendorList(status);
      setVendorModalList(data);
    } catch (err: any) {
      logHelper('error', `업체 목록 조회 실패: ${err.message}`);
    } finally {
      setLoadingVendors(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadVendorModalList(vendorFilterStatus);
      // 모달이 처음 열릴 때는 편집 및 등록 폼 닫기
      setEditingVendor(null);
      setShowAddForm(false);
      setRegVendorName('');
      setRegVendorCode('');
      setRegVendorTel('');
    }
  }, [isOpen]);

  // 필터 토글 전환 핸들러
  const handleToggleFilter = () => {
    const nextStatus = vendorFilterStatus === 1 ? -1 : 1;
    setVendorFilterStatus(nextStatus);
    loadVendorModalList(nextStatus);
    // 필터 전환 시 폼 닫기
    setEditingVendor(null);
    setShowAddForm(false);
  };

  // 신규 등록 / 수정 저장 공용 핸들러
  const handleSaveVendor = async () => {
    if (!regVendorName.trim()) return alert('업체명을 입력하십시오.');
    if (!regVendorCode.trim()) return alert('업체코드를 입력하십시오.');

    try {
      if (editingVendor) {
        // 1. 정보 수정 (업체코드는 readOnly)
        logHelper('info', `업체 ID ${editingVendor.vendorId} 정보 수정 중...`);
        await updateVendor(editingVendor.vendorId, {
          vendorName: regVendorName.trim(),
          vendorCode: regVendorCode.trim(), // 수정불가 상태로 전달
          vendorTel: regVendorTel.trim()
        });
        logHelper('success', `업체 정보가 수정되었습니다.`);
      } else {
        // 2. 신규 생성
        logHelper('info', `신규 업체 "${regVendorName.trim()}" 생성 중...`);
        await createVendor({
          vendorName: regVendorName.trim(),
          vendorCode: regVendorCode.trim(),
          vendorTel: regVendorTel.trim()
        });
        logHelper('success', `신규 업체 등록 완료.`);
      }

      // 상태 초기화 및 폼 닫기
      setRegVendorName('');
      setRegVendorCode('');
      setRegVendorTel('');
      setEditingVendor(null);
      setShowAddForm(false);
      
      loadVendorModalList(vendorFilterStatus);
      if (onRefreshMasterData) {
        onRefreshMasterData();
      }
    } catch (err: any) {
      logHelper('error', `업체 저장 실패: ${err.message}`);
      alert(`저장 실패: ${err.message}`);
    }
  };

  // 수정 모드 전환
  const handleEditClick = (v: Vendor) => {
    setShowAddForm(false); // 등록 폼은 닫음
    setEditingVendor(v);
    setRegVendorName(v.vendorName);
    setRegVendorCode(v.vendorCode);
    setRegVendorTel(v.vendorTel || '');
  };

  // 삭제(비활성화) 핸들러
  const handleDeleteVendor = async (id: number, name: string) => {
    if (!confirm(`업체 "${name}"을 정말 비활성(삭제) 처리하시겠습니까?\n이 업체와 연동된 상품들의 표시가 제한될 수 있습니다.`)) return;
    try {
      logHelper('info', `업체 ID ${id} 삭제 진행...`);
      await deleteVendor(id);
      logHelper('success', `업체 삭제 완료.`);
      loadVendorModalList(vendorFilterStatus);
      if (onRefreshMasterData) {
        onRefreshMasterData();
      }
    } catch (err: any) {
      logHelper('error', `업체 삭제 실패: ${err.message}`);
      alert(`삭제 실패: ${err.message}`);
    }
  };

  // 복구(활성화) 핸들러
  const handleRestoreVendor = async (id: number, name: string) => {
    if (!confirm(`업체 "${name}"을 정말 활성 상태로 복구하시겠습니까?`)) return;
    try {
      logHelper('info', `업체 ID ${id} 복구 진행...`);
      await restoreVendor(id);
      logHelper('success', `업체 복구 완료.`);
      loadVendorModalList(vendorFilterStatus);
      if (onRefreshMasterData) {
        onRefreshMasterData();
      }
    } catch (err: any) {
      logHelper('error', `업체 복구 실패: ${err.message}`);
      alert(`복구 실패: ${err.message}`);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg h-[90vh] max-h-[90vh] flex flex-col overflow-hidden">
        
        {/* 1. 헤더 */}
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
            <Building2 size={16} className="text-indigo-600" />
            <span>업체(납품사) 마스터 관리</span>
          </h3>
          <button 
            onClick={onClose}
            className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* 2. 본문 */}
        <div className="p-4 flex-1 overflow-y-auto space-y-4 custom-scrollbar text-slate-800 flex flex-col min-h-0">
          
          {/* 상단 컨트롤 툴바 */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-2 flex-shrink-0">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
              🏢 {vendorFilterStatus === 1 ? '등록된 업체 목록' : '삭제된 업체 목록'} ({vendorModalList.length}개)
            </span>
            <div className="flex items-center gap-1.5">
              <Tooltip content={vendorFilterStatus === 1 ? "삭제된 업체 보기" : "활성 업체 보기"}>
                <button
                  onClick={handleToggleFilter}
                  className={`p-1.5 border rounded-lg transition-all shadow-sm flex items-center justify-center w-8 h-8 cursor-pointer ${
                    vendorFilterStatus === 1
                      ? 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'
                  }`}
                >
                  {vendorFilterStatus === 1 ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </Tooltip>
              <Tooltip content={vendorFilterStatus === -1 ? "활성 뷰로 이동 및 새 업체 등록" : (showAddForm ? "등록 폼 닫기" : "새 업체 등록")}>
                <button
                  onClick={() => {
                    setEditingVendor(null);
                    setRegVendorName('');
                    setRegVendorCode('');
                    setRegVendorTel('');
                    if (vendorFilterStatus === -1) {
                      setVendorFilterStatus(1);
                      loadVendorModalList(1);
                      setShowAddForm(true);
                    } else {
                      setShowAddForm(!showAddForm);
                    }
                  }}
                  className={`p-1.5 border rounded-lg transition-all shadow-sm flex items-center justify-center w-8 h-8 cursor-pointer ${
                    showAddForm && vendorFilterStatus === 1
                      ? 'bg-amber-50 border-amber-255 text-amber-600 hover:bg-amber-100'
                      : 'bg-indigo-50 border-indigo-200 text-indigo-600 hover:bg-indigo-100'
                  }`}
                >
                  {showAddForm && vendorFilterStatus === 1 ? <X size={14} /> : <Plus size={14} />}
                </button>
              </Tooltip>
            </div>
          </div>

          {/* 업체 피드 목록 리스트 */}
          <div className="flex-1 min-h-0 overflow-y-auto">
            {loadingVendors ? (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400 gap-1.5">
                <Loader2 className="animate-spin text-indigo-500" size={24} />
                <span className="text-xs font-semibold">업체 정보 불러오는 중...</span>
              </div>
            ) : vendorModalList.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs font-medium border-2 border-dashed border-slate-100 rounded-xl">
                {vendorFilterStatus === 1 ? '등록된 활성 업체가 없습니다.' : '삭제된 비활성 업체가 없습니다.'}
              </div>
            ) : (
              <div className="border border-slate-150 rounded-xl overflow-hidden divide-y divide-slate-100 max-h-[380px] overflow-y-auto custom-scrollbar">
                {vendorModalList.map((v) => (
                  <div key={v.vendorId} className="p-2.5 bg-white hover:bg-slate-50/50 flex justify-between items-center transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-xs text-slate-700 truncate">{v.vendorName}</span>
                        <span className="px-1 py-0.2 bg-slate-100 text-slate-500 rounded text-[8px] font-mono font-bold shrink-0">
                          {v.vendorCode}
                        </span>
                      </div>
                      <span className="text-[9px] text-slate-400 block font-mono mt-0.5">{v.vendorTel || '전화번호 미등록'}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {vendorFilterStatus === 1 ? (
                        <>
                          <Tooltip content="업체 수정">
                            <button
                              onClick={() => handleEditClick(v)}
                              className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 text-slate-500 hover:text-amber-600 transition-all flex items-center justify-center w-5 h-5 shadow-xs cursor-pointer"
                            >
                              <Pencil size={11} />
                            </button>
                          </Tooltip>
                          <Tooltip content="업체 비활성(삭제)">
                            <button
                              onClick={() => handleDeleteVendor(v.vendorId, v.vendorName)}
                              className="p-1 rounded-lg border border-rose-150 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-all flex items-center justify-center w-5 h-5 shadow-xs cursor-pointer"
                            >
                              <Trash2 size={11} />
                            </button>
                          </Tooltip>
                        </>
                      ) : (
                        <Tooltip content="업체 복구(활성화)">
                          <button
                            onClick={() => handleRestoreVendor(v.vendorId, v.vendorName)}
                            className="p-1 rounded-lg border border-emerald-150 bg-white hover:bg-emerald-50 text-slate-500 hover:text-emerald-600 transition-all flex items-center justify-center w-5 h-5 shadow-xs cursor-pointer"
                          >
                            <RotateCcw size={11} />
                          </button>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. 하단 신규 등록 / 수정 폼 드로워 */}
          {(showAddForm || editingVendor) && (
            <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl space-y-2.5 flex-shrink-0 animate-slide-up">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-wider">
                  {editingVendor ? '📝 납품업체 정보 수정' : '➕ 신규 납품업체 추가'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setEditingVendor(null);
                    setRegVendorName('');
                    setRegVendorCode('');
                    setRegVendorTel('');
                  }}
                  className="text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] text-slate-400 font-bold block mb-0.5">업체명 (필수)</label>
                  <input 
                    type="text"
                    placeholder="예: (주)해농푸드"
                    value={regVendorName}
                    onChange={e => setRegVendorName(e.target.value)}
                    className="w-full border border-slate-200 p-1.5 rounded-lg text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-400 font-bold block mb-0.5">
                    업체코드 {editingVendor ? '(수정 불가)' : '(대문자만)'}
                  </label>
                  <input 
                    type="text"
                    placeholder="예: HN"
                    value={regVendorCode}
                    readOnly={!!editingVendor}
                    maxLength={2}
                    onChange={e => {
                      // 영문 대문자 및 숫자 강제 치환 및 가드 적용
                      const val = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
                      setRegVendorCode(val);
                    }}
                    className={`w-full border p-1.5 rounded-lg text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none ${
                      editingVendor 
                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed select-none' 
                        : 'bg-white border-slate-200'
                    }`}
                  />
                </div>
              </div>
              <div>
                <label className="text-[9px] text-slate-400 font-bold block mb-0.5">대표 전화번호</label>
                <input 
                  type="text"
                  placeholder="예: 02-1234-5678"
                  value={regVendorTel}
                  onChange={e => setRegVendorTel(e.target.value)}
                  className="w-full border border-slate-200 p-1.5 rounded-lg text-xs bg-white focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
              <button
                onClick={handleSaveVendor}
                className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm cursor-pointer"
              >
                {editingVendor ? '정보 수정 완료' : '업체 등록 저장'}
              </button>
            </div>
          )}

        </div>

        {/* 4. 푸터 */}
        <div className="p-3 border-t border-slate-100 bg-slate-50 flex-shrink-0 text-right">
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            닫기
          </button>
        </div>

      </div>
    </div>
  );
};

export default VendorManagementModal;
