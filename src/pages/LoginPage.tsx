import { useState, useEffect } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useLocation } from 'wouter';

export default function LoginPage() {
  const [userId, setUserId] = useState('');
  const [userName, setUserName] = useState('');
  const [error, setError] = useState('');
  const [, navigate] = useLocation();

  useEffect(() => {
    if (localStorage.getItem('grmarket_user')) {
      navigate('/');
    }
  }, []);

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!userId.trim() || !userName.trim()) {
      setError('회원 ID와 이름을 입력해주세요.');
      return;
    }
    localStorage.setItem('grmarket_user', JSON.stringify({ userId: Number(userId), userName: userName.trim() }));
    window.dispatchEvent(new Event('grmarket-auth-change'));
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 px-6 py-4">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 hover:opacity-80 transition-opacity"
        >
          <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-sky-500 rounded-xl flex items-center justify-center shadow-sm">
            <ShoppingBag className="w-4 h-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="text-lg font-extrabold text-slate-800 tracking-tight">그냥마켓</span>
        </button>
      </header>

      {/* 로그인 폼 */}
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
              <label className="block text-sm font-medium text-slate-600 mb-1.5">회원 ID</label>
              <input
                type="number"
                placeholder="회원 번호를 입력하세요"
                value={userId}
                onChange={e => setUserId(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-600 mb-1.5">이름</label>
              <input
                type="text"
                placeholder="이름을 입력하세요"
                value={userName}
                onChange={e => setUserName(e.target.value)}
                className="w-full border border-slate-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent"
                required
              />
            </div>

            {error && (
              <p className="text-red-500 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition-colors text-sm mt-2"
            >
              로그인
            </button>
          </form>

          <p className="text-center text-xs text-slate-400 mt-6">
            DB에 등록된 회원 ID와 이름을 입력하세요.
          </p>
        </div>
      </div>
    </div>
  );
}
