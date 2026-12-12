'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  History,
  LogIn,
  LogOut,
  Sparkles,
  User,
  ShieldCheck,
  Mail,
  Lock,
  AlertCircle,
  CheckCircle,
} from 'lucide-react';
import {
  signInWithGoogle,
  signInWithPassword,
  signUpWithPassword,
  signOut,
  isSupabaseConnected,
} from '@/lib/supabase';
import { UserProfile } from '@/types/menu';

interface NavbarProps {
  userProfile: UserProfile | null;
  onRefreshProfile?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ userProfile, onRefreshProfile }) => {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMethod, setAuthMethod] = useState<'google' | 'email'>('google');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const supabaseActive = isSupabaseConnected();

  const handleGoogleLogin = async () => {
    setIsSigningIn(true);
    setErrorMessage(null);
    const { error } = await signInWithGoogle();
    if (error) {
      setErrorMessage(error.message);
      setIsSigningIn(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage('אנא הזן כתובת אימייל וסיסמה');
      return;
    }

    setIsSigningIn(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      if (isSignUp) {
        const { error } = await signUpWithPassword(email, password);
        if (error) throw error;
        setSuccessMessage('נרשמת בהצלחה! במידה ונדרש אימות במייל, אנא בדוק את תיבת הדואר הנכנס.');
      } else {
        const { error } = await signInWithPassword(email, password);
        if (error) throw error;
        setSuccessMessage('התחברת בהצלחה!');
        setTimeout(() => {
          setShowAuthModal(false);
          if (onRefreshProfile) onRefreshProfile();
          window.location.reload();
        }, 800);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'שגיאה בהתחברות באמצעות אימייל.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    if (onRefreshProfile) onRefreshProfile();
    window.location.reload();
  };

  const remainingScans = userProfile?.scans_remaining ?? 3;

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-xs transition-all">
        <div className="max-w-md mx-auto px-4 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <span className="text-xl">🍽️</span>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-l from-emerald-800 to-teal-700 bg-clip-text text-transparent">
                  KosherLens
                </span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.5 rounded-full border border-emerald-200">
                  AI
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium -mt-0.5">
                כשר-לנס • סורק תפריטים
              </p>
            </div>
          </Link>

          {/* Actions & Status */}
          <div className="flex items-center gap-2">
            {/* Scans Quota Badge */}
            <div
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                remainingScans > 0
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
              title="יתרת סריקות תפריטים חינמיות"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              <span>{remainingScans} סריקות</span>
            </div>

            {/* History Link */}
            <Link
              href="/history"
              className="p-2 text-slate-600 hover:text-emerald-700 hover:bg-slate-100 rounded-xl transition-colors"
              title="היסטוריית סריקות"
            >
              <History className="w-5 h-5" />
            </Link>

            {/* Auth Trigger */}
            {userProfile && !userProfile.is_guest && userProfile.email ? (
              <button
                onClick={() => setShowAuthModal(true)}
                className="w-8 h-8 rounded-full bg-emerald-700 text-white flex items-center justify-center font-bold text-xs ring-2 ring-emerald-500/30"
                title={`מחובר: ${userProfile.email}`}
              >
                {userProfile.email[0].toUpperCase()}
              </button>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="flex items-center gap-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-slate-600" />
                <span>התחבר</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Auth & Profile Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 relative text-center">
            <button
              onClick={() => {
                setShowAuthModal(false);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            >
              ✕
            </button>

            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3 shadow-inner">
              <ShieldCheck className="w-8 h-8" />
            </div>

            <h3 className="text-lg font-bold text-slate-800 mb-1">
              חשבון KosherLens
            </h3>

            {userProfile && !userProfile.is_guest && userProfile.email ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-500">
                  מחובר כ- <span className="font-semibold text-slate-700">{userProfile.email}</span>
                </p>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-right text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">מסלול:</span>
                    <span className="font-bold text-emerald-700">
                      {userProfile.role === 'pro' ? '⭐ Pro ללא הגבלה' : 'חינמי (Free)'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">סריקות שנותרו:</span>
                    <span className="font-bold text-slate-800">{userProfile.scans_remaining}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">רמת כשרות שמורה:</span>
                    <span className="font-bold text-slate-800">
                      {userProfile.dietary_level === 'PESCATARIAN_KOSHER_FISH'
                        ? 'דגים וצמחוני'
                        : userProfile.dietary_level === 'KOSHER_STYLE'
                        ? 'מפריד בשר וחלב'
                        : 'צמחוני מוקפד'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-rose-200 text-rose-600 font-medium text-sm hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  התנתק מהחשבון
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Method selector tabs */}
                <div className="flex bg-slate-100 p-1 rounded-2xl gap-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMethod('google');
                      setErrorMessage(null);
                    }}
                    className={`flex-1 py-1.5 rounded-xl transition-all ${
                      authMethod === 'google'
                        ? 'bg-white text-slate-800 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    Google
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMethod('email');
                      setErrorMessage(null);
                    }}
                    className={`flex-1 py-1.5 rounded-xl transition-all ${
                      authMethod === 'email'
                        ? 'bg-white text-slate-800 shadow-xs'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    אימייל וסיסמה
                  </button>
                </div>

                {errorMessage && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs text-right space-y-1">
                    <div className="flex items-center gap-1 font-bold">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>התחברות לא הצליחה:</span>
                    </div>
                    <p className="text-[11px] leading-relaxed">{errorMessage}</p>
                  </div>
                )}

                {successMessage && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs text-right flex items-start gap-1.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p className="text-[11px] leading-relaxed">{successMessage}</p>
                  </div>
                )}

                {authMethod === 'google' ? (
                  <div className="space-y-3">
                    <button
                      onClick={handleGoogleLogin}
                      disabled={isSigningIn}
                      className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-2xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm shadow-xs transition-all active:scale-[0.98] cursor-pointer"
                    >
                      <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path
                          fill="#4285F4"
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        />
                      </svg>
                      {isSigningIn ? 'מתחבר...' : 'התחבר עם Google'}
                    </button>
                    <p className="text-[11px] text-slate-400">
                      💡 אם Google אינו מופעל עדיין ב-Supabase שלך, השתמש בלשונית &quot;אימייל וסיסמה&quot;.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleEmailAuth} className="space-y-2.5 text-right">
                    <div className="relative">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="כתובת אימייל"
                        required
                        className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      />
                      <Mail className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                    </div>

                    <div className="relative">
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="סיסמה (לפחות 6 תווים)"
                        required
                        minLength={6}
                        className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                      />
                      <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
                    </div>

                    <button
                      type="submit"
                      disabled={isSigningIn}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
                    >
                      {isSigningIn
                        ? 'מעבד...'
                        : isSignUp
                        ? 'צור חשבון חדש'
                        : 'התחבר לחשבון'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsSignUp(!isSignUp);
                        setErrorMessage(null);
                      }}
                      className="w-full text-center text-[11px] text-emerald-700 font-semibold hover:underline cursor-pointer pt-1"
                    >
                      {isSignUp
                        ? 'כבר יש לך חשבון? התחבר כאן'
                        : 'אין לך חשבון? הירשם עכשיו'}
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => setShowAuthModal(false)}
                  className="w-full py-2 text-xs text-slate-500 hover:text-slate-700 font-medium cursor-pointer"
                >
                  המשך כאורח בינתיים (סריקת ניסיון)
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
