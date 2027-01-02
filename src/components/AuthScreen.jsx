import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, Lock, Loader2, Cloud, CloudOff, AlertCircle } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { isSupabaseConfigured } from '../lib/supabase';

export default function AuthScreen() {
  const { signIn } = useFinance();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signIn({ email, password });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7FA] flex flex-col justify-center px-5 py-10 max-w-md mx-auto">
      <div className="mb-8 text-center">
        <img
          src="/icon-192.png"
          alt="Project X"
          className="inline-block w-14 h-14 rounded-2xl shadow-lg shadow-indigo-600/20 mb-4"
        />
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Project X</h1>
        <p className="text-sm text-slate-500 mt-1.5">
          Personal finance, custom cycles & savings.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200/80">
        <div className="flex items-center gap-2.5 mb-5">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Private Access</h2>
            <p className="text-[11px] text-slate-500">Sign in with your personal credentials.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full px-4 py-3 rounded-xl bg-[#F7F7FA] border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 pr-11 rounded-xl bg-[#F7F7FA] border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-600 font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Signing in...
              </>
            ) : (
              <>
                Log in to Project X <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-center gap-1.5 text-[11px]">
          {isSupabaseConfigured ? (
            <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
              <Cloud className="w-3.5 h-3.5" /> Cloud Sync Enabled
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
              <CloudOff className="w-3.5 h-3.5" /> Supabase env vars missing
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
