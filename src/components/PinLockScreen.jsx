import React, { useState } from 'react';
import { Lock, Delete, LogOut } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';

export default function PinLockScreen() {
  const { unlockWithPin, signOut } = useFinance();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  async function handleDigit(d) {
    if (pin.length >= 4) return;
    setError('');
    const next = pin + d;
    setPin(next);
    if (next.length === 4) {
      try {
        await unlockWithPin(next);
      } catch (err) {
        setError(err.message || 'Incorrect PIN');
        setTimeout(() => setPin(''), 350);
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7FA] flex flex-col items-center justify-center px-6 py-8">
      <div className="w-full max-w-xs bg-white rounded-3xl p-6 border border-slate-200/80 shadow-lg text-center space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">App Locked</h1>
          <p className="text-xs text-slate-500 mt-0.5">Enter your 4-digit PIN to continue</p>
        </div>

        <div className="flex items-center justify-center gap-3 py-1">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`w-3.5 h-3.5 rounded-full transition ${
                error
                  ? 'bg-rose-500'
                  : pin.length > i
                    ? 'bg-indigo-600 scale-110'
                    : 'bg-slate-200'
              }`}
            />
          ))}
        </div>

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleDigit(n)}
              className="h-12 rounded-2xl bg-[#F7F7FA] hover:bg-indigo-50 text-base font-bold text-slate-800 transition active:scale-95"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={signOut}
            className="h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-100 transition"
            aria-label="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 rounded-2xl bg-[#F7F7FA] hover:bg-indigo-50 text-base font-bold text-slate-800 transition active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => setPin((p) => p.slice(0, -1))}
            className="h-12 rounded-2xl bg-[#F7F7FA] hover:bg-slate-100 text-slate-600 flex items-center justify-center transition"
            aria-label="Backspace"
          >
            <Delete className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
