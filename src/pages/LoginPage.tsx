import { useState, useEffect } from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { useLocation } from 'wouter';
import * as authApi from '../api/auth';
import { getMyInfo } from '../api/user';

type ModalType = 'join' | 'findId' | 'findPw' | null;

const JOIN_INIT = {
  loginId: '', password: '', passwordConfirm: '', name: '', email: '', phone: '',
  termsOfService: false, privacyPolicy: false, marketingConsent: false,
};

export default function LoginPage() {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [, navigate] = useLocation();

  const [modal, setModal] = useState<ModalType>(null);

  const [joinForm, setJoinForm] = useState(JOIN_INIT);
  const [joinError, setJoinError] = useState('');
  const [joinLoading, setJoinLoading] = useState(false);

  const [idCheckMsg, setIdCheckMsg] = useState({ text: '', isError: false });
  const [emailCheckMsg, setEmailCheckMsg] = useState({ text: '', isError: false });  

  const [findIdForm, setFindIdForm] = useState({ name: '', email: '' });
  const [findIdResult, setFindIdResult] = useState('');
  const [findIdError, setFindIdError] = useState('');
  const [findIdLoading, setFindIdLoading] = useState(false);

  const [findPwForm, setFindPwForm] = useState({ loginId: '', email: '' });
  const [findPwDone, setFindPwDone] = useState(false);
  const [findPwError, setFindPwError] = useState('');
  const [findPwLoading, setFindPwLoading] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('grmarket_user')) navigate('/');
  }, [navigate]);

  // 💡 [추가] 아이디 실시간 중복 검사 (0.5초 딜레이)
  useEffect(() => {
    if (joinForm.loginId.length < 4) {
      setIdCheckMsg({ text: '', isError: false });
      return;
    }
    // 0.5초 동안 추가 입력이 없으면 백엔드에 쏨!
    const timer = setTimeout(async () => {
      try {
        // authApi.checkId 는 프론트엔드 API 파일에 새로 만들어야 함!
        const isDuplicate = await authApi.checkId(joinForm.loginId);
        if (isDuplicate) {
          setIdCheckMsg({ text: '이미 사용 중인 아이디입니다.', isError: true });
        } else {
          setIdCheckMsg({ text: '사용 가능한 아이디입니다.', isError: false });
        }
      } catch (e) {
        setIdCheckMsg({ text: '검사 중 오류가 발생했습니다.', isError: true });
      }
    }, 500);

    return () => clearTimeout(timer); // 타자를 계속 치면 기존 타이머 취소
  }, [joinForm.loginId]);

  // 💡 [추가] 이메일 실시간 중복 검사 (0.5초 딜레이)
  useEffect(() => {
    // 이메일 형식이 대충 맞을 때만 검사
    if (!joinForm.email.includes('@')) {
      setEmailCheckMsg({ text: '', isError: false });
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const isDuplicate = await authApi.checkEmail(joinForm.email);
        if (isDuplicate) {
          setEmailCheckMsg({ text: '이미 가입된 이메일입니다.', isError: true });
        } else {
          setEmailCheckMsg({ text: '사용 가능한 이메일입니다.', isError: false });
        }
      } catch (e) {
        setEmailCheckMsg({ text: '검사 중 오류가 발생했습니다.', isError: true });
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [joinForm.email]);

  function closeModal() {
    setModal(null);
    setJoinForm(JOIN_INIT);
    setJoinError('');
    setFindIdForm({ name: '', email: '' });
    setFindIdResult('');
    setFindIdError('');
    setFindPwForm({ loginId: '', email: '' });
    setFindPwDone(false);
    setFindPwError('');
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.login({ loginId, password });
      const info = await getMyInfo().catch(() => null);
      localStorage.setItem('grmarket_user', JSON.stringify({
        loginId,
        name: info?.name ?? loginId,
        role: info?.role ?? '1',
      }));
      window.dispatchEvent(new Event('grmarket-auth-change'));
      navigate('/');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setJoinError('');
    if (joinForm.password !== joinForm.passwordConfirm) {
      setJoinError('비밀번호가 일치하지 않습니다.');
      return;
    }
    if (!joinForm.termsOfService || !joinForm.privacyPolicy) {
      setJoinError('필수 약관에 동의해주세요.');
      return;
    }
    setJoinLoading(true);
    try {
      await authApi.join({
        loginId: joinForm.loginId,
        password: joinForm.password,
        name: joinForm.name,
        email: joinForm.email,
        phone: joinForm.phone,
        termsOfService: joinForm.termsOfService,
        privacyPolicy: joinForm.privacyPolicy,
        marketingConsent: joinForm.marketingConsent,
      });
      alert('회원가입이 완료되었습니다!');
      closeModal();
    } catch (err: unknown) {
      setJoinError(err instanceof Error ? err.message : '회원가입에 실패했습니다.');
    } finally {
      setJoinLoading(false);
    }
  }

  async function handleFindId(e: React.FormEvent) {
    e.preventDefault();
    setFindIdError('');
    setFindIdResult('');
    setFindIdLoading(true);
    try {
      const id = await authApi.findId(findIdForm);
      setFindIdResult(id);
    } catch (err: unknown) {
      setFindIdError(err instanceof Error ? err.message : '아이디를 찾을 수 없습니다.');
    } finally {
      setFindIdLoading(false);
    }
  }

  async function handleFindPw(e: React.FormEvent) {
    e.preventDefault();
    setFindPwError('');
    setFindPwLoading(true);
    try {
      await authApi.findPw({ loginId: findPwForm.loginId, email: findPwForm.email });
      setFindPwDone(true);
    } catch (err: unknown) {
      setFindPwError(err instanceof Error ? err.message : '비밀번호 찾기에 실패했습니다.');
    } finally {
      setFindPwLoading(false);
    }
  }

  const inputCls = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <button onClick={() => navigate('/')} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-sky-500 rounded-xl flex items-center justify-center shadow-sm">
            <ShoppingBag className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-lg font-extrabold text-slate-800 tracking-tight">그냥마켓</span>
        </button>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm w-full max-w-md p-8">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-sky-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-md">
              <ShoppingBag className="w-8 h-8 text-white" strokeWidth={2.5} />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">로그인</h1>
            <p className="text-slate-400 text-sm mt-1">그냥마켓에 오신 것을 환영합니다</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">아이디</label>
              <input
                type="text"
                placeholder="아이디를 입력하세요"
                value={loginId}
                onChange={e => setLoginId(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">비밀번호</label>
              <input
                type="password"
                placeholder="비밀번호를 입력하세요"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent"
                required
              />
            </div>

            {error && (
              <p className="text-red-500 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition-colors text-sm mt-2 disabled:opacity-50"
            >
              {loading ? '로그인 중...' : '로그인'}
            </button>
          </form>

          <div className="flex items-center justify-center gap-4 mt-5 text-xs text-slate-500">
            <button onClick={() => setModal('join')} className="hover:text-sky-600 hover:underline transition-colors">
              회원가입
            </button>
            <span className="text-slate-200">|</span>
            <button onClick={() => setModal('findId')} className="hover:text-sky-600 hover:underline transition-colors">
              아이디 찾기
            </button>
            <span className="text-slate-200">|</span>
            <button onClick={() => setModal('findPw')} className="hover:text-sky-600 hover:underline transition-colors">
              비밀번호 찾기
            </button>
          </div>
        </div>
      </div>

      {/* 모달 오버레이 */}
      {modal && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4"
          onClick={e => { if (e.target === e.currentTarget) closeModal(); }}
        >
          {/* 회원가입 모달 */}
          {modal === 'join' && (
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-slate-800">회원가입</h2>
                <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleJoin} className="space-y-3">
                {([
                  { label: '아이디 *', key: 'loginId', type: 'text', placeholder: '아이디를 입력하세요' },
                  { label: '비밀번호 *', key: 'password', type: 'password', placeholder: '비밀번호를 입력하세요' },
                  { label: '비밀번호 확인 *', key: 'passwordConfirm', type: 'password', placeholder: '비밀번호를 다시 입력하세요' },
                  { label: '이름 *', key: 'name', type: 'text', placeholder: '이름을 입력하세요' },
                  { label: '이메일', key: 'email', type: 'email', placeholder: 'example@email.com' },
                  { label: '전화번호', key: 'phone', type: 'tel', placeholder: '010-0000-0000' },
                ] as { label: string; key: keyof typeof JOIN_INIT; type: string; placeholder: string }[]).map(({ label, key, type, placeholder }) => (
                  <div key={key}>
                    <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
                    <input
                      type={type}
                      placeholder={placeholder}
                      value={joinForm[key] as string}
                      onChange={e => setJoinForm(f => ({ ...f, [key]: e.target.value }))}
                      className={inputCls}
                      required={label.includes('*')}
                    />
                {/* 💡 [추가] 실시간 메시지 출력 부분 */}
                {key === 'loginId' && idCheckMsg.text && (
                  <p className={`text-xs mt-1 ${idCheckMsg.isError ? 'text-red-500' : 'text-emerald-500'}`}>
                    {idCheckMsg.text}
                  </p>
                )}
                {key === 'email' && emailCheckMsg.text && (
                  <p className={`text-xs mt-1 ${emailCheckMsg.isError ? 'text-red-500' : 'text-emerald-500'}`}>
                    {emailCheckMsg.text}
                  </p>
                )}
                  </div>
                ))}

                <div className="border border-slate-200 rounded-lg p-3 space-y-2">
                  <p className="text-xs font-semibold text-slate-700">약관 동의</p>
                  {([
                    { key: 'termsOfService', label: '[필수] 이용약관 동의' },
                    { key: 'privacyPolicy', label: '[필수] 개인정보처리방침 동의' },
                    { key: 'marketingConsent', label: '[선택] 마케팅 정보 수신 동의' },
                  ] as { key: keyof typeof JOIN_INIT; label: string }[]).map(({ key, label }) => (
                    <label key={key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={joinForm[key] as boolean}
                        onChange={e => setJoinForm(f => ({ ...f, [key]: e.target.checked }))}
                        className="w-4 h-4 accent-sky-600"
                      />
                      <span className="text-xs text-slate-600">{label}</span>
                    </label>
                  ))}
                </div>

                {joinError && (
                  <p className="text-red-500 text-xs bg-red-50 border border-red-200 rounded px-3 py-2">{joinError}</p>
                )}

                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={closeModal} className="flex-1 py-2.5 border border-slate-300 text-slate-600 text-sm rounded-lg hover:bg-slate-50">
                    취소
                  </button>
                  <button type="submit" disabled={joinLoading} className="flex-1 py-2.5 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700 disabled:opacity-50">
                    {joinLoading ? '처리 중...' : '가입하기'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 아이디 찾기 모달 */}
          {modal === 'findId' && (
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-slate-800">아이디 찾기</h2>
                <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {findIdResult ? (
                <div className="text-center py-4">
                  <p className="text-sm text-slate-500 mb-2">회원님의 아이디는</p>
                  <p className="text-2xl font-bold text-sky-600">{findIdResult}</p>
                  <p className="text-sm text-slate-500 mt-1">입니다.</p>
                  <button onClick={closeModal} className="mt-6 w-full py-2.5 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700">
                    확인
                  </button>
                </div>
              ) : (
                <form onSubmit={handleFindId} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">이름</label>
                    <input
                      type="text"
                      placeholder="이름을 입력하세요"
                      value={findIdForm.name}
                      onChange={e => setFindIdForm(f => ({ ...f, name: e.target.value }))}
                      className={inputCls}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">이메일</label>
                    <input
                      type="email"
                      placeholder="example@email.com"
                      value={findIdForm.email}
                      onChange={e => setFindIdForm(f => ({ ...f, email: e.target.value }))}
                      className={inputCls}
                      required
                    />
                  </div>

                  {findIdError && (
                    <p className="text-red-500 text-xs bg-red-50 border border-red-200 rounded px-3 py-2">{findIdError}</p>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button type="button" onClick={closeModal} className="flex-1 py-2.5 border border-slate-300 text-slate-600 text-sm rounded-lg hover:bg-slate-50">
                      취소
                    </button>
                    <button type="submit" disabled={findIdLoading} className="flex-1 py-2.5 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700 disabled:opacity-50">
                      {findIdLoading ? '조회 중...' : '찾기'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* 비밀번호 찾기 모달 */}
          {modal === 'findPw' && (
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-slate-800">비밀번호 찾기</h2>
                <button onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {findPwDone ? (
                <div className="text-center py-4">
                  <p className="text-sm text-slate-600">임시 비밀번호가 발급되었습니다.</p>
                  <p className="text-xs text-slate-400 mt-1">등록된 이메일로 전송됩니다.</p>
                  <button onClick={closeModal} className="mt-6 w-full py-2.5 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700">
                    확인
                  </button>
                </div>
              ) : (
                <form onSubmit={handleFindPw} className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">아이디</label>
                    <input
                      type="text"
                      placeholder="아이디를 입력하세요"
                      value={findPwForm.loginId}
                      onChange={e => setFindPwForm(f => ({ ...f, loginId: e.target.value }))}
                      className={inputCls}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">이메일</label>
                    <input
                      type="email"
                      placeholder="example@email.com"
                      value={findPwForm.email}
                      onChange={e => setFindPwForm(f => ({ ...f, email: e.target.value }))}
                      className={inputCls}
                      required
                    />
                  </div>

                  {findPwError && (
                    <p className="text-red-500 text-xs bg-red-50 border border-red-200 rounded px-3 py-2">{findPwError}</p>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button type="button" onClick={closeModal} className="flex-1 py-2.5 border border-slate-300 text-slate-600 text-sm rounded-lg hover:bg-slate-50">
                      취소
                    </button>
                    <button type="submit" disabled={findPwLoading} className="flex-1 py-2.5 bg-sky-600 text-white text-sm font-bold rounded-lg hover:bg-sky-700 disabled:opacity-50">
                      {findPwLoading ? '처리 중...' : '찾기'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
