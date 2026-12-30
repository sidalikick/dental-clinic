import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Shield, Lock, User, ChevronRight, AlertCircle } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';

export default function ReceptionLogin() {
  const navigate = useNavigate();
  const { clinicInfo } = useClinic();
  const [credentials, setCredentials] = useState(() => {
    try {
      const savedUsername = localStorage.getItem('savedReceptionUsername') || '';
      return { username: savedUsername, password: '' };
    } catch {
      return { username: '', password: '' };
    }
  });
  const [rememberMe, setRememberMe] = useState(() => {
    try {
      return Boolean(localStorage.getItem('savedReceptionUsername'));
    } catch {
      return false;
    }
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });

      const data = await res.json();

      if (res.ok) {
        if (data.role === 'reception' || data.role === 'doctor') {
          try {
            if (rememberMe) {
              localStorage.setItem('savedReceptionUsername', credentials.username.trim());
            } else {
              localStorage.removeItem('savedReceptionUsername');
            }
          } catch {
            // ignore storage errors
          }
          localStorage.setItem('role', 'reception');
          localStorage.setItem('user', JSON.stringify(data));
          navigate('/reception/dashboard', { replace: true });
        } else {
          setError('عذراً، هذا الحساب ليس لديه صلاحيات الاستقبال');
        }
      } else {
        setError(data.message || (res.status >= 500 ? 'تعذّر الاتصال بقاعدة البيانات حالياً' : 'بيانات الدخول غير صحيحة'));
      }
    } catch {
      setError('حدث خطأ في الاتصال بالسيرفر');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F7F9FA] text-slate-900">
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-teal-700 transition">
          <ChevronRight size={18} />
          العودة للرئيسية
        </Link>
        <span className="text-sm font-bold text-slate-900 truncate max-w-[180px] sm:max-w-none">
          {clinicInfo?.name || 'عيادة طب الأسنان'}
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center mx-auto mb-3">
              <Shield size={24} />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900">بوابة الاستقبال</h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              سجّل الدخول لإدارة حجوزات اليوم والطابور
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div role="alert" className="bg-rose-50 text-rose-700 p-3 rounded-xl text-xs sm:text-sm font-medium border border-rose-200 flex items-start gap-2">
                <AlertCircle size={17} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="rec-username" className="block text-xs font-bold text-slate-700 mb-1.5">
                اسم المستخدم
              </label>
              <div className="relative">
                <User size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="rec-username"
                  name="username"
                  autoComplete="username"
                  type="text"
                  required
                  autoFocus={!credentials.username}
                  className="w-full h-12 bg-white border border-slate-300 rounded-xl pr-10 pl-4 text-base outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 transition"
                  value={credentials.username}
                  onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                  placeholder="أدخل اسم المستخدم"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rec-password" className="block text-xs font-bold text-slate-700 mb-1.5">
                كلمة المرور
              </label>
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="rec-password"
                  name="password"
                  autoComplete="current-password"
                  type="password"
                  required
                  className="w-full h-12 bg-white border border-slate-300 rounded-xl pr-10 pl-4 text-base outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 transition"
                  value={credentials.password}
                  onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                  placeholder="أدخل كلمة المرور"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-600 font-medium cursor-pointer select-none pt-0.5">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setRememberMe(checked);
                  if (!checked) {
                    try {
                      localStorage.removeItem('savedReceptionUsername');
                    } catch {
                      // ignore storage errors
                    }
                  }
                }}
                className="w-4 h-4 rounded border-slate-300 text-teal-700 accent-teal-700 cursor-pointer"
              />
              <span>حفظ تفاصيل تسجيل الدخول (تذكّرني)</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-teal-700 hover:bg-teal-800 text-white text-base font-bold rounded-xl transition active:scale-[0.99] shadow-sm mt-2 disabled:opacity-60"
            >
              {loading ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
