import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, Lock, Loader2, Cloud, CloudOff } from 'lucide-react';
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
    <div className="min-h-screen bg-[#F3F4F2] flex flex-col justify-center px-5 py-10 max-w-md mx-auto">
      <div className="mb-8 text-center">
        <img
          src="/icon.svg"
          alt="Project X"
          className="inline-block w-14 h-14 rounded-2xl shadow-lg shadow-amber-950/15 mb-4"
        />
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-700">Project X</h1>
        <p className="text-sm text-slate-500 mt-1.5">
          Personal finance, custom monthly cycles & savings.
        </p>
      </div>

      <div className="bg-[#FBFBF9] rounded-3xl p-6 shadow-sm border border-slate-200/70">
        <div className="flex items-center gap-2 mb-5">
          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-700">Private Access</h2>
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
              className="w-full px-4 py-3 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/30 focus:border-slate-500"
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
                className="w-full px-4 py-3 pr-11 rounded-xl bg-[#F3F4F2] border border-slate-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400/30 focus:border-slate-500"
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
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#5B7083] hover:bg-[#4A5D6E] text-[#FBFBF9] font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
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

        <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-center gap-1.5 text-[11px]">
          {isSupabaseConfigured ? (
            <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
              <Cloud className="w-3.5 h-3.5" /> Cloud Sync Enabled (Supabase)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-700 font-medium">
              <CloudOff className="w-3.5 h-3.5" /> Local Only (Supabase env vars missing)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
