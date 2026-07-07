import { useState, useEffect } from 'react';
import { Search, X, User, Clock, Shield, AlertCircle } from 'lucide-react';
import { fetchWithAuth } from '../../api/apiClient';

// --- Types ---
interface AdminUserListDto {
  userId: number;
  loginId: string;
  name: string;
  status: string;
  role: string;
  createdAt: string;
}

interface LoginHistoryInfo {
  ipAddress: string;
  loginAt: string;
}

interface AdminUserDetailDto {
  userId: number;
  loginId: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  role: string;
  createdAt: string;
  loginHistories: LoginHistoryInfo[];
}

// --- API Helper ---
const BASE_URL = '/api/admin/users';

// 💡 네가 짜둔 헬퍼 함수 안에서 '쌩 fetch' 대신 'fetchWithAuth'를 쓰도록 변경!
async function fetchAdminData(url: string, options: RequestInit = {}) {
  // 이제 토큰 꺼내는 로직은 fetchWithAuth가 하니까 여기선 삭제됨!

  const res = await fetchWithAuth(url, options);
  const json = await res.json();

  if (!res.ok || !json.success) {
    throw new Error(json.error?.message || json.message || 'API 요청 실패');
  }
  return json.data;
}

// --- Component ---
export default function UserManagement() {
  const [users, setUsers] = useState<AdminUserListDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // 검색 조건
  const [searchParams, setSearchParams] = useState({ name: '', status: '', role: '' });

  // 상세 모달 상태
  const [selectedUser, setSelectedUser] = useState<AdminUserDetailDto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // 수정 폼 상태
  const [editForm, setEditForm] = useState({ status: '', role: '' });
  const [isSaving, setIsSaving] = useState(false);

  // 기존 상태들 아래에 추가. 흥 페이징을 닮을 번호판이다. 닥치고 받아라.
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // 1. 회원 목록 불러오기
  const loadUsers = async () => {
    setLoading(true);
    setError('');
    try {
      const query = new URLSearchParams({
        ...Object.fromEntries(Object.entries(searchParams).filter(([_, v]) => v !== '')),
        page: currentPage.toString(), // 🚨 현재 페이지 번호 챙겨가기!
      }).toString();

      const data = await fetchAdminData(`${BASE_URL}${query ? `?${query}` : ''}`);

      // 🚨 스프링 Page 객체에 맞게 쪼개서 담기!
      setUsers(data.content);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 💡 페이지가 바뀔 때마다 자동으로 API 다시 쏘기
  useEffect(() => {
    loadUsers();
  }, [currentPage]); // 검색 조건(searchParams)이 바뀔 때는 0페이지로 초기화하는 로직도 나중에 추가하면 좋아!

  // 2. 상세 정보 열기
  const handleOpenDetail = async (userId: number) => {
    setDetailLoading(true);
    try {
      const data = await fetchAdminData(`${BASE_URL}/${userId}`);
      setSelectedUser(data);
      setEditForm({ status: data.status, role: data.role });
    } catch (err: any) {
      alert(`상세 정보 로딩 실패: ${err.message}`);
    } finally {
      setDetailLoading(false);
    }
  };

  // 3. 회원 정보 수정 (저장)
  const handleSaveUpdate = async () => {
    if (!selectedUser) return;
    if (!confirm('회원 정보를 수정하시겠습니까?')) return;

    setIsSaving(true);
    try {
      await fetchAdminData(`${BASE_URL}/${selectedUser.userId}`, {
        method: 'PUT',
        body: JSON.stringify(editForm)
      });
      alert('성공적으로 수정되었습니다.');
      setSelectedUser(null); // 모달 닫기
      loadUsers(); // 목록 새로고침
    } catch (err: any) {
      alert(`수정 실패: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (iso: string) => {
    if (!iso) return '-';
    return new Date(iso).toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-6">
      {/* 헤더 & 검색 영역 */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800">회원 관리</h2>
          <p className="text-sm text-slate-500">전체 회원 목록을 조회하고 권한을 관리합니다.</p>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); loadUsers(); }} className="flex flex-wrap gap-2 w-full md:w-auto">
          <select
            value={searchParams.role}
            onChange={e => setSearchParams({...searchParams, role: e.target.value})}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-400 focus:outline-none"
          >
            <option value="">전체 권한</option>
            <option value="USER">일반 사용자 (USER)</option>
            <option value="ADMIN">관리자 (ADMIN)</option>
          </select>
          <select
            value={searchParams.status}
            onChange={e => setSearchParams({...searchParams, status: e.target.value})}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-400 focus:outline-none"
          >
            <option value="">전체 상태</option>
            <option value="ACTIVE">정상 (ACTIVE)</option>
            <option value="WITHDRAWN">탈퇴 (WITHDRAWN)</option>
            <option value="BANNED">정지 (BANNED)</option>
          </select>
          <input
            type="text"
            placeholder="이름 검색"
            value={searchParams.name}
            onChange={e => setSearchParams({...searchParams, name: e.target.value})}
            className="border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-400 focus:outline-none"
          />
          <button type="submit" className="bg-slate-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-900 flex items-center gap-2">
            <Search className="w-4 h-4" /> 검색
          </button>
        </form>
      </div>

      {/* 에러 표시 */}
      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg flex items-center gap-2 text-sm border border-red-200">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      {/* 리스트 테이블 */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
              <tr>
                <th className="px-4 py-3">NO</th>
                <th className="px-4 py-3">이름</th>
                <th className="px-4 py-3">아이디</th>
                <th className="px-4 py-3">권한</th>
                <th className="px-4 py-3">상태</th>
                <th className="px-4 py-3">가입일</th>
                <th className="px-4 py-3 text-center">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">데이터를 불러오는 중입니다...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">조회된 회원이 없습니다.</td></tr>
              ) : (
                users.map((user) => (
                  <tr key={user.userId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-slate-500">{user.userId}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{user.name}</td>
                    <td className="px-4 py-3 text-slate-600">{user.loginId}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${user.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleOpenDetail(user.userId)}
                        className="text-sky-600 bg-sky-50 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-sky-100"
                      >
                        상세/수정
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {/* 💡 페이지네이션 버튼 영역 추가 */}
      <div className="flex items-center justify-center gap-2 py-6">
        <button
          onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
          disabled={currentPage === 0}
          className="px-3 py-1 text-sm font-medium border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-30"
        >
          이전
        </button>
        <span className="text-sm font-bold text-slate-700">
          {currentPage + 1} / {totalPages === 0 ? 1 : totalPages}
        </span>
        <button
          onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
          disabled={currentPage >= totalPages - 1}
          className="px-3 py-1 text-sm font-medium border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-30"
        >
          다음
        </button>
      </div>
        </div>
      </div>

      {/* 상세/수정 모달 */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl">
            {/* 모달 헤더 */}
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-slate-600" />
                <h3 className="font-bold text-slate-800">회원 상세 정보</h3>
              </div>
              <button onClick={() => setSelectedUser(null)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>

            {/* 모달 바디 */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {detailLoading ? (
                <p className="text-center text-slate-400 py-10">상세 정보를 불러오는 중...</p>
              ) : (
                <>
                  {/* 기본 정보 */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <p className="text-xs text-slate-400 mb-1">이름 / 아이디</p>
                      <p className="font-medium text-slate-800">{selectedUser.name} <span className="text-slate-500 text-sm">({selectedUser.loginId})</span></p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <p className="text-xs text-slate-400 mb-1">가입일</p>
                      <p className="font-medium text-slate-800">{formatDate(selectedUser.createdAt)}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <p className="text-xs text-slate-400 mb-1">이메일</p>
                      <p className="font-medium text-slate-800">{selectedUser.email || '-'}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg">
                      <p className="text-xs text-slate-400 mb-1">연락처</p>
                      <p className="font-medium text-slate-800">{selectedUser.phone || '-'}</p>
                    </div>
                  </div>

                  {/* 수정 폼 */}
                  <div className="border border-sky-200 bg-sky-50 p-4 rounded-lg space-y-4">
                    <h4 className="text-sm font-bold text-sky-800 flex items-center gap-1"><User className="w-4 h-4" /> 권한 및 상태 수정</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">권한 (Role)</label>
                        <select
                          value={editForm.role}
                          onChange={(e) => setEditForm({...editForm, role: e.target.value})}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-400 focus:outline-none"
                        >
                          <option value="USER">USER (일반)</option>
                          <option value="ADMIN">ADMIN (관리자)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">상태 (Status)</label>
                        <select
                          value={editForm.status}
                          onChange={(e) => setEditForm({...editForm, status: e.target.value})}
                          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-sky-400 focus:outline-none"
                        >
                          <option value="ACTIVE">ACTIVE (정상)</option>
                          <option value="WITHDRAWN">WITHDRAWN (탈퇴)</option>
                          <option value="BANNED">BANNED (정지)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* 로그인 이력 */}
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1 mb-3"><Clock className="w-4 h-4" /> 최근 로그인 이력 (최대 10건)</h4>
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                          <tr>
                            <th className="px-4 py-2">접속 일시</th>
                            <th className="px-4 py-2">IP 주소</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {selectedUser.loginHistories.length === 0 ? (
                            <tr><td colSpan={2} className="px-4 py-4 text-center text-slate-400">로그인 이력이 없습니다.</td></tr>
                          ) : (
                            selectedUser.loginHistories.map((hist, idx) => (
                              <tr key={idx}>
                                <td className="px-4 py-2 text-slate-700">{formatDate(hist.loginAt)}</td>
                                <td className="px-4 py-2 text-slate-500">{hist.ipAddress}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* 모달 푸터 */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                onClick={() => setSelectedUser(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-200 transition-colors"
              >
                닫기
              </button>
              <button
                onClick={handleSaveUpdate}
                disabled={isSaving}
                className="px-4 py-2 rounded-lg text-sm font-bold bg-sky-600 text-white hover:bg-sky-700 transition-colors disabled:opacity-50"
              >
                {isSaving ? '저장 중...' : '변경사항 저장'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
