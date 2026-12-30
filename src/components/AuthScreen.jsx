import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { isSupabaseConfigured } from '../lib/supabase';

export default function AuthScreen() {
  const { signIn, signUp, resetPassword, enterDemoMode } = useFinance();
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await signIn({ email, password });
      } else if (mode === 'signup') {
        if (!name.trim()) throw new Error('Please enter your name');
        if (password.length < 6) throw new Error('Password must be at least 6 characters');
        await signUp({ email, password, name });
      } else {
        await resetPassword(email);
        setInfo('If an account exists for this email, reset instructions have been sent.');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F8F6] flex flex-col justify-center px-5 py-10 max-w-md mx-auto">
      <div className="mb-8 text-center">
        <img
          src="/icon.svg"
          alt="Project X"
          className="inline-block w-14 h-14 rounded-2xl shadow-lg shadow-emerald-950/15 mb-4"
        />
        <h1 className="text-3xl font-extrabold tracking-tight text-[#11382B]">Project X</h1>
        <p className="text-sm text-zinc-500 mt-1.5">
          Smart daily budgets, carry-forward savings & clarity.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-zinc-200/70">
        <div className="flex gap-1 p-1 bg-zinc-100 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setInfo(''); }}
            className={`flex-1 py-2 text-sm font-semibold rounded-xl transition ${
              mode === 'login' ? 'bg-white text-[#11382B] shadow-xs' : 'text-zinc-500'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(''); setInfo(''); }}
            className={`flex-1 py-2 text-sm font-semibold rounded-xl transition ${
              mode === 'signup' ? 'bg-white text-[#11382B] shadow-xs' : 'text-zinc-500'
            }`}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                className="w-full px-4 py-3 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
            />
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-zinc-600">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setError(''); setInfo(''); }}
                    className="text-xs font-medium text-emerald-700 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 pr-11 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          {info && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-[#11382B] hover:bg-[#174b3a] text-white font-semibold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Log in to Project X'
                : mode === 'signup'
                  ? 'Create Free Account'
                  : 'Send Reset Link'}
            <ArrowRight className="w-4 h-4" />
          </button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setInfo(''); }}
              className="w-full py-2 text-xs font-semibold text-zinc-500 hover:text-zinc-800"
            >
              Back to Log in
            </button>
          )}
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-zinc-400 font-medium">or preview instantly</span>
          </div>
        </div>

        <button
          type="button"
          onClick={enterDemoMode}
          className="w-full py-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#11382B] border border-emerald-200 font-semibold text-sm flex items-center justify-center gap-2 transition"
        >
          <Sparkles className="w-4 h-4 text-emerald-600" />
          Try Interactive Demo Mode
        </button>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-zinc-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>
            {isSupabaseConfigured
              ? 'Secured with Supabase Auth & Row Level Security'
              : 'Offline-first local storage active (connect Supabase in .env)'}
          </span>
        </div>
      </div>
    </div>
  );
}
