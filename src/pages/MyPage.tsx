import { useState, useEffect } from 'react';
import { User, Lock, Trash2, ChevronRight, ClipboardList, MapPin } from 'lucide-react';
import { useLocation } from 'wouter';
import * as userApi from '../api/user';
import type { UserInfo } from '../api/user';
import * as addressApi from '../api/address';
import type { AddressItem } from '../api/address';
import { getMyInquiries } from '@/features/inquiry/api/inquiry';
import type { InquiryItem } from '@/features/inquiry/api/inquiry';
// import { fetchAddresses, saveAddress, deleteAddress } from '../api/address';
// import type { Address, AddressSaveRequest } from '../api/address';
type Address = any;
type AddressSaveRequest = any;
import Header from '../components/Header';


type Tab = 'info' | 'profile' | 'password' | 'address' | 'inquiry' | 'withdraw';

const TAB_LIST: { key: Tab; label: string; icon: React.ReactNode }[] = [
  { key: 'info', label: '내 정보', icon: <User className="w-4 h-4" /> },
  { key: 'profile', label: '정보 수정', icon: <ChevronRight className="w-4 h-4" /> },
  { key: 'password', label: '비밀번호 변경', icon: <Lock className="w-4 h-4" /> },
  { key: 'address', label: '배송지 관리', icon: <MapPin className="w-4 h-4" /> }, // 👈 이거 배송지임
  { key: 'inquiry', label: '내 문의내역', icon: <ClipboardList className="w-4 h-4" /> },
  { key: 'withdraw', label: '회원 탈퇴', icon: <Trash2 className="w-4 h-4" /> },
];

function fmtDate(iso: string) {
  return new Date(iso).toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

const STATUS_LABEL: Record<string, string> = { PENDING: '답변 대기', ANSWERED: '답변 완료' };
const STATUS_CLS: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-600 border-amber-200',
  ANSWERED: 'bg-emerald-50 text-emerald-600 border-emerald-200',
};

export default function MyPage() {
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<Tab>('info');

  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [infoLoading, setInfoLoading] = useState(true);


  const [profileForm, setProfileForm] = useState({ email: '', phone: '' });
  const [profileMsg, setProfileMsg] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', newPasswordCheck: '' });
  const [pwMsg, setPwMsg] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwLoading, setPwLoading] = useState(false);

  const [withdrawConfirm, setWithdrawConfirm] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [withdrawLoading, setWithdrawLoading] = useState(false);

  const [inquiryList, setInquiryList] = useState<InquiryItem[]>([]);
  const [inquiryLoading, setInquiryLoading] = useState(false);
  const [inquiryError, setInquiryError] = useState('');
  const [openInquiry, setOpenInquiry] = useState<number | null>(null);

  const [addressList, setAddressList] = useState<AddressItem[]>([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    recipient: '', phone: '', zipCode: '', address: '', detailAddress: '', isDefault: false
  });

  const handleSetDefault = async (addressNo: number) => {
    if (!confirm('이 배송지를 기본 배송지로 설정하시겠습니까?')) return;
    try {
      await addressApi.setDefaultAddress(addressNo);
      alert('기본 배송지로 변경되었습니다.');
      // 목록 갱신 (이전 버튼 클릭 로직에서 썼던 addressApi 그대로 사용)
      const newList = await addressApi.getAddressList();
      setAddressList(newList);
    } catch (err: any) {
      alert(err.message);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem('grmarket_user');
    if (!stored) { navigate('/login'); return; }

    userApi.getMyInfo()
      .then((data: any) => { // 🚨 any로 잠시 풀어줘서 에러 끄기
        if (data) {
          setUserInfo(data);
          // 🚨 email이나 phone이 null일 때를 대비해 기본값 '' 세팅
          setProfileForm({ email: data.email ?? '', phone: data.phone ?? '' });
        } else {
          const storedData = JSON.parse(localStorage.getItem('grmarket_user') ?? '{}');
          setUserInfo({ loginId: storedData.loginId ?? '', name: storedData.name ?? '', email: null, phone: null, createdAt: '', role: storedData.role ?? 'USER' });
        }
      })
      .catch((err) => {
        console.error("데이터 로딩 실패:", err);
      })
      .finally(() => setInfoLoading(false));
  }, [navigate]);

  function handleTabChange(t: Tab) {
    setTab(t);
    setProfileMsg(''); setProfileError('');
    setPwMsg(''); setPwError('');
    setWithdrawConfirm(''); setWithdrawError('');
    setOpenInquiry(null);
    if (t === 'inquiry') {
      const stored = JSON.parse(localStorage.getItem('grmarket_user') ?? '{}');
      const loginId = stored.loginId ?? '';
      if (!loginId) return;
      setInquiryLoading(true);
      setInquiryError('');
      getMyInquiries(loginId)
        .then(setInquiryList)
        .catch(e => setInquiryError(e instanceof Error ? e.message : '불러오지 못했습니다.'))
        .finally(() => setInquiryLoading(false));
    }

    if (t === 'address') {
      setAddressLoading(true);
      addressApi.getAddressList()
        .then(setAddressList)
        .catch(e => console.error("배송지 불러오기 실패:", e))
        .finally(() => setAddressLoading(false));
    }
  }

  async function handleProfileUpdate(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(''); setProfileError('');
    setProfileLoading(true);
    try {
      await userApi.updateProfile(profileForm);
      setProfileMsg('정보가 수정되었습니다.');
      setUserInfo(prev => prev ? { ...prev, ...profileForm } : prev);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : '정보 수정에 실패했습니다.');
    } finally {
      setProfileLoading(false);
    }
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(''); setPwError('');
    if (pwForm.newPassword !== pwForm.newPasswordCheck) {
      setPwError('새 비밀번호가 일치하지 않습니다.');
      return;
    }
    setPwLoading(true);
    try {
      await userApi.updatePassword(pwForm);
      setPwMsg('비밀번호가 변경되었습니다.');
      setPwForm({ currentPassword: '', newPassword: '', newPasswordCheck: '' });
    } catch (err: unknown) {
      setPwError(err instanceof Error ? err.message : '비밀번호 변경에 실패했습니다.');
    } finally {
      setPwLoading(false);
    }
  }

  async function handleWithdraw(e: React.FormEvent) {
    e.preventDefault();
    setWithdrawError('');
    if (withdrawConfirm !== '탈퇴') {
      setWithdrawError('"탈퇴"를 입력해주세요.');
      return;
    }
    setWithdrawLoading(true);
    try {
      await userApi.withdraw();
      localStorage.removeItem('grmarket_user');
      window.dispatchEvent(new Event('grmarket-auth-change'));
      alert('회원 탈퇴가 완료되었습니다.');
      navigate('/');
    } catch (err: unknown) {
      setWithdrawError(err instanceof Error ? err.message : '회원 탈퇴에 실패했습니다.');
    } finally {
      setWithdrawLoading(false);
    }
  }

  const inputCls = 'w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400';

  function formatDate(iso: string) {
    return iso ? new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : '-';
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <div className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-slate-800 mb-6">마이페이지</h1>

        <div className="flex gap-6">
          {/* 사이드 탭 */}
          <aside className="w-44 flex-shrink-0">
            <nav className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              {TAB_LIST.map(({ key, label, icon }) => (
                <button
                  key={key}
                  onClick={() => handleTabChange(key)}
                  className={`w-full flex items-center gap-2.5 px-4 py-3 text-sm font-medium transition-colors border-b border-slate-100 last:border-0 ${
                    tab === key
                      ? 'bg-sky-50 text-sky-600'
                      : 'text-slate-600 hover:bg-slate-50'
                  } ${key === 'withdraw' ? (tab === key ? 'text-red-500 bg-red-50' : 'text-red-400 hover:bg-red-50') : ''}`}
                >
                  {icon}
                  {label}
                </button>
              ))}
            </nav>
          </aside>

          {/* 콘텐츠 */}
          <div className="flex-1 bg-white rounded-xl border border-slate-200 p-6">
            {/* 내 정보 */}
            {tab === 'info' && (
              <div>
                <h2 className="text-base font-bold text-slate-800 mb-5">내 정보</h2>
                {infoLoading ? (
                  <p className="text-sm text-slate-400">불러오는 중...</p>
                ) : userInfo ? (
                  <dl className="space-y-4">
                    {[
                      { label: '아이디', value: userInfo.loginId },
                      { label: '이름', value: userInfo.name },
                      { label: '이메일', value: userInfo.email ?? '-' },
                      { label: '전화번호', value: userInfo.phone ?? '-' },
                      { label: '가입일', value: formatDate(userInfo.createdAt) },
                    ].map(({ label, value }) => (
                      <div key={label} className="flex items-center gap-4 py-3 border-b border-slate-100 last:border-0">
                        <dt className="w-24 text-xs font-medium text-slate-400 flex-shrink-0">{label}</dt>
                        <dd className="text-sm text-slate-800">{value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </div>
            )}

            {/* 정보 수정 */}
            {tab === 'profile' && (
              <div>
                <h2 className="text-base font-bold text-slate-800 mb-5">정보 수정</h2>
                <p className="text-xs text-slate-400 mb-4">이메일과 전화번호를 변경할 수 있습니다.</p>
                <form onSubmit={handleProfileUpdate} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">이메일</label>
                    <input
                      type="email"
                      placeholder="example@email.com"
                      value={profileForm.email}
                      onChange={e => setProfileForm(f => ({ ...f, email: e.target.value }))}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">전화번호</label>
                    <input
                      type="tel"
                      placeholder="010-0000-0000"
                      value={profileForm.phone}
                      onChange={e => setProfileForm(f => ({ ...f, phone: e.target.value }))}
                      className={inputCls}
                    />
                  </div>

                  {profileError && <p className="text-red-500 text-xs bg-red-50 border border-red-200 rounded px-3 py-2">{profileError}</p>}
                  {profileMsg && <p className="text-emerald-600 text-xs bg-emerald-50 border border-emerald-200 rounded px-3 py-2">{profileMsg}</p>}

                  <button
                    type="submit"
                    disabled={profileLoading}
                    className="w-full py-2.5 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700 disabled:opacity-50 mt-2"
                  >
                    {profileLoading ? '저장 중...' : '저장하기'}
                  </button>
                </form>
              </div>
            )}

            {/* 비밀번호 변경 */}
            {tab === 'password' && (
              <div>
                <h2 className="text-base font-bold text-slate-800 mb-5">비밀번호 변경</h2>
                <form onSubmit={handlePasswordUpdate} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">현재 비밀번호</label>
                    <input
                      type="password"
                      placeholder="현재 비밀번호를 입력하세요"
                      value={pwForm.currentPassword}
                      onChange={e => setPwForm(f => ({ ...f, currentPassword: e.target.value }))}
                      className={inputCls}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">새 비밀번호</label>
                    <input
                      type="password"
                      placeholder="새 비밀번호를 입력하세요"
                      value={pwForm.newPassword}
                      onChange={e => setPwForm(f => ({ ...f, newPassword: e.target.value }))}
                      className={inputCls}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">새 비밀번호 확인</label>
                    <input
                      type="password"
                      placeholder="새 비밀번호를 다시 입력하세요"
                      value={pwForm.newPasswordCheck}
                      onChange={e => setPwForm(f => ({ ...f, newPasswordCheck: e.target.value }))}
                      className={inputCls}
                      required
                    />
                  </div>

                  {pwError && <p className="text-red-500 text-xs bg-red-50 border border-red-200 rounded px-3 py-2">{pwError}</p>}
                  {pwMsg && <p className="text-emerald-600 text-xs bg-emerald-50 border border-emerald-200 rounded px-3 py-2">{pwMsg}</p>}

                  <button
                    type="submit"
                    disabled={pwLoading}
                    className="w-full py-2.5 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700 disabled:opacity-50 mt-2"
                  >
                    {pwLoading ? '변경 중...' : '변경하기'}
                  </button>
                </form>
              </div>
            )}

            {/* 배송지 관리 */}
            {tab === 'address' && (
              <div>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-base font-bold text-slate-800">배송지 관리</h2>
                  <button
                    onClick={() => setShowAddressForm(!showAddressForm)}
                    className="text-xs font-bold text-sky-600 bg-sky-50 px-3 py-1.5 rounded-lg hover:bg-sky-100"
                  >
                    {showAddressForm ? '취소' : '+ 새 배송지 추가'}
                  </button>
                </div>

                {/* 새 배송지 추가 폼 */}
                {showAddressForm && (
                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    try {
                      await addressApi.saveAddress(addressForm);
                      alert('배송지가 저장되었습니다.');
                      setShowAddressForm(false);
                      setAddressForm({ recipient: '', phone: '', zipCode: '', address: '', detailAddress: '', isDefault: false });
                      // 저장 후 목록 갱신
                      const newList = await addressApi.getAddressList();
                      setAddressList(newList);
                    } catch (err: any) {
                      alert(err.message);
                    }
                  }} className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5">받는 사람</label>
                        <input required type="text" className={inputCls} value={addressForm.recipient} onChange={e => setAddressForm(f => ({...f, recipient: e.target.value}))} />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1.5">연락처</label>
                        <input required type="tel" className={inputCls} value={addressForm.phone} onChange={e => setAddressForm(f => ({...f, phone: e.target.value}))} />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-1">
                        <label className="block text-xs font-medium text-slate-600 mb-1.5">우편번호</label>
                        <input required type="text" className={inputCls} value={addressForm.zipCode} onChange={e => setAddressForm(f => ({...f, zipCode: e.target.value}))} />
                      </div>
                      <div className="col-span-2">
                        <label className="block text-xs font-medium text-slate-600 mb-1.5">기본 주소</label>
                        <input required type="text" className={inputCls} value={addressForm.address} onChange={e => setAddressForm(f => ({...f, address: e.target.value}))} />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1.5">상세 주소</label>
                      <input type="text" className={inputCls} value={addressForm.detailAddress} onChange={e => setAddressForm(f => ({...f, detailAddress: e.target.value}))} />
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={addressForm.isDefault} onChange={e => setAddressForm(f => ({...f, isDefault: e.target.checked}))} className="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500" />
                      <span className="text-sm text-slate-700 font-medium">기본 배송지로 설정</span>
                    </label>
                    <button type="submit" className="w-full py-2 bg-slate-800 text-white text-sm font-bold rounded-lg hover:bg-slate-900">
                      저장하기
                    </button>
                  </form>
                )}

                {/* 배송지 목록 */}
                {addressLoading ? (
                  <p className="text-sm text-slate-400">불러오는 중...</p>
                ) : addressList.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-10 bg-slate-50 rounded-lg">등록된 배송지가 없습니다.</p>
                ) : (
                  <div className="space-y-3">
                    {addressList.map(addr => (
                      <div key={addr.addressNo} className="border border-slate-200 rounded-lg p-4 flex justify-between items-center bg-white">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            {/* 💡 수취자 이름 */}
                            <span className="font-bold text-sm text-slate-800">{addr.recipient}</span>
                            {/* 💡 수취자 전화번호 추가 */}
                            <span className="text-sm text-slate-500">{addr.phone}</span>

                            {addr.isDefault && <span className="text-[10px] font-bold bg-sky-100 text-sky-600 px-1.5 py-0.5 rounded">기본배송지</span>}
                          </div>
                          {/* 💡 기본 주소 + 상세 주소 나란히 출력 */}
                          <p className="text-sm text-slate-600">
                            {addr.address} {addr.detailAddress && <span>{addr.detailAddress}</span>}
                          </p>
                        </div>

                        {/* 기존 버튼 감싸는 영역 유지 */}
                        <div className="flex flex-col gap-2">
                          {!addr.isDefault && (
                            <button
                              onClick={() => handleSetDefault(addr.addressNo)}
                              className="text-xs text-slate-500 border border-slate-200 bg-slate-50 px-2.5 py-1.5 rounded hover:bg-slate-100"
                            >
                              기본 배송지 선택
                            </button>
                          )}
                          <button
                            onClick={async () => {
                              if(confirm('정말 삭제하시겠습니까?')) {
                                try {
                                  await addressApi.deleteAddress(addr.addressNo);
                                  setAddressList(prev => prev.filter(a => a.addressNo !== addr.addressNo));
                                } catch(err: any) { alert(err.message); }
                              }
                            }}
                            className="text-xs text-red-500 border border-red-200 bg-red-50 px-2.5 py-1.5 rounded hover:bg-red-100"
                          >
                            삭제
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 내 문의내역 */}
            {tab === 'inquiry' && (
              <div>
                <h2 className="text-base font-bold text-slate-800 mb-5">내 문의내역</h2>
                {inquiryLoading ? (
                  <p className="text-sm text-slate-400">불러오는 중...</p>
                ) : inquiryError ? (
                  <p className="text-sm text-red-500 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{inquiryError}</p>
                ) : inquiryList.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-10">접수한 문의가 없습니다.</p>
                ) : (
                  <div className="space-y-3">
                    {inquiryList.map(inq => (
                      <div key={inq.inquiryId} className="border border-slate-200 rounded-xl overflow-hidden">
                        <button
                          onClick={() => setOpenInquiry(prev => prev === inq.inquiryId ? null : inq.inquiryId)}
                          className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-xs text-slate-400 mr-2">{inq.type}</span>
                              <span className="text-sm font-semibold text-slate-800">{inq.title}</span>
                              <p className="text-xs text-slate-400 mt-0.5">{fmtDate(inq.createdAt)}</p>
                            </div>
                            <span className={`flex-shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full border ${STATUS_CLS[inq.status] ?? ''}`}>
                              {STATUS_LABEL[inq.status] ?? inq.status}
                            </span>
                          </div>
                        </button>
                        {openInquiry === inq.inquiryId && (
                          <div className="border-t border-slate-100 px-4 py-4 space-y-3">
                            <div className="bg-slate-50 rounded-lg px-4 py-3">
                              <p className="text-xs text-slate-400 mb-1">문의 내용</p>
                              <p className="text-sm text-slate-700 whitespace-pre-line">{inq.content}</p>
                            </div>
                            {inq.status === 'ANSWERED' && inq.answer ? (
                              <div className="bg-sky-50 border border-sky-100 rounded-lg px-4 py-3">
                                <p className="text-xs text-sky-500 mb-1">답변 · {inq.answeredAt ? fmtDate(inq.answeredAt) : ''}</p>
                                <p className="text-sm text-slate-700 whitespace-pre-line">{inq.answer}</p>
                              </div>
                            ) : (
                              <p className="text-xs text-slate-400 px-1">아직 답변이 등록되지 않았습니다.</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 회원 탈퇴 */}
            {tab === 'withdraw' && (
              <div>
                <h2 className="text-base font-bold text-red-500 mb-2">회원 탈퇴</h2>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-5 text-xs text-red-600 space-y-1">
                  <p className="font-semibold">탈퇴 전 꼭 확인하세요</p>
                  <p>· 탈퇴 시 모든 주문·결제 내역이 더 이상 조회되지 않을 수 있습니다.</p>
                  <p>· 계정 상태가 WITHDRAWN으로 변경되며 재가입 시 동일 아이디 사용이 제한될 수 있습니다.</p>
                  <p>· 탈퇴 후에는 되돌릴 수 없습니다.</p>
                </div>
                <form onSubmit={handleWithdraw} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      탈퇴하려면 아래 입력창에 <span className="font-bold text-red-500">탈퇴</span>를 입력하세요
                    </label>
                    <input
                      type="text"
                      placeholder="탈퇴"
                      value={withdrawConfirm}
                      onChange={e => setWithdrawConfirm(e.target.value)}
                      className="w-full border border-red-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                      required
                    />
                  </div>

                  {withdrawError && <p className="text-red-500 text-xs bg-red-50 border border-red-200 rounded px-3 py-2">{withdrawError}</p>}

                  <button
                    type="submit"
                    disabled={withdrawLoading || withdrawConfirm !== '탈퇴'}
                    className="w-full py-2.5 bg-red-500 text-white text-sm font-bold rounded-lg hover:bg-red-600 disabled:opacity-40 mt-2"
                  >
                    {withdrawLoading ? '처리 중...' : '회원 탈퇴'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
