import React, { useState } from 'react';
import { Brain, Lock, Sparkles, AlertCircle, Info } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';

interface AuthScreenProps {
  onLoginSuccess: (user: { name: string; email: string; uid?: string; isGoogle?: boolean }) => void;
}

export default function AuthScreen({ onLoginSuccess }: AuthScreenProps) {
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMessage('');
    setLoading(true);

    if (!isFirebaseConfigured) {
      // In sandbox/local fallback mode, show standard clinical feedback and simulate a Google login
      setInfoMessage('Notice: Cloud connection is pending. We have initiated a secure Sandbox Google Auth bypass using patient.demo@gmail.com so you can test the multi-device workspace interface!');
      setTimeout(() => {
        onLoginSuccess({
          name: 'Demo Google User',
          email: 'patient.demo@gmail.com',
          uid: 'sandbox-google-uid-123',
          isGoogle: true
        });
      }, 1500);
      return;
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      onLoginSuccess({
        name: user.displayName || 'Google User',
        email: user.email || '',
        uid: user.uid,
        isGoogle: true
      });
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      setError(err.message || 'Failed to authenticate with Google Account.');
      setLoading(false);
    }
  };

  return (
    <div id="auth-root" className="min-h-screen bg-gradient-to-tr from-sky-50 via-teal-50/50 to-emerald-50/30 text-slate-800 flex items-center justify-center p-4 font-sans no-print select-none">
      <div className="bg-white border border-slate-100 rounded-3xl p-8 max-w-sm w-full shadow-lg relative overflow-hidden">
        {/* Ambient background blur circles */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-teal-50 rounded-full blur-3xl -z-10 translate-x-8 -translate-y-8" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-sky-50 rounded-full blur-3xl -z-10 -translate-x-8 translate-y-8" />

        {/* Brand identity header */}
        <div className="text-center mb-6">
          <div className="inline-flex bg-teal-600 text-white p-3 rounded-2xl shadow-md shadow-teal-600/10 mb-3">
            <Brain className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight leading-none mb-1.5">Symptom Recovery Portal</h2>
          <p className="text-[10px] leading-relaxed text-slate-500 font-semibold px-2">Tracking your daily anxiety, mood, and checklists.</p>
        </div>

        {/* Sync Info */}
        <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl text-[10.5px] text-slate-600 leading-relaxed mb-6 flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 font-bold text-slate-800">
            <Lock className="w-3.5 h-3.5 text-teal-600 shrink-0" />
            <span className="uppercase tracking-wider text-[9px] font-black">Google Cloud Data Sync</span>
          </div>
          <p className="font-semibold">
            Signing in with Google connects your account and automatically synchronizes your logs across devices.
          </p>
          <p className="text-[10px] text-slate-400 font-semibold leading-normal">
            Your tracking history, symptom assessments, and preferences are securely saved to the cloud so you never lose your progress.
          </p>
        </div>

        {/* Alert Error Dialog */}
        {error && (
          <div className="bg-rose-50 border border-rose-150 p-3 rounded-xl text-xs text-rose-700 font-semibold mb-4 leading-relaxed flex items-start gap-2 animate-shake">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Info Dialogue */}
        {infoMessage && (
          <div className="bg-sky-50 border border-sky-150 p-3 rounded-xl text-[10.5px] text-sky-850 font-bold mb-4 leading-relaxed flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-600" />
            <span>{infoMessage}</span>
          </div>
        )}

        {/* Google Authentication Button */}
        <div>
          <button
            type="button"
            id="btn-google-signin"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full h-12 flex items-center justify-center gap-3 border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-150 rounded-xl text-xs font-black text-slate-700 shadow-sm cursor-pointer transition-all active:scale-[0.99] disabled:opacity-50"
          >
            <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M5.266 9.765A7.077 7.077 0 0 1 12 4.909c1.69 0 3.218.6 4.418 1.582L19.91 3C17.782 1.145 15.055 0 12 0 7.355 0 3.327 2.673 1.345 6.582l3.921 3.183z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.275c0-.827-.074-1.624-.21-2.402H12v4.582h6.455c-.277 1.48-.1.913-1.127 2.21l3.882 3.01C23.486 17.65 24 15.131 24 12.275z"
              />
              <path
                fill="#FBBC05"
                d="M5.266 14.235L1.345 17.42A11.97 11.97 0 0 0 12 24c3.082 0 5.864-1.018 7.973-2.735l-3.882-3.009c-1.114.755-2.527 1.205-4.091 1.205-2.909 0-5.418-1.964-6.291-4.609z"
              />
              <path
                fill="#34A853"
                d="M1.345 6.582C.49 8.258 0 10.09 0 12c0 1.91.49 3.742 1.345 5.418l4.921-3.183a6.974 6.974 0 0 1 0-8.418l-4.921-3.183z"
              />
            </svg>
            <span className="uppercase tracking-wider">{loading ? 'Accessing Secure Auth...' : 'Continue with Google Account'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
