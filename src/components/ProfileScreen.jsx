import React, { useEffect, useState } from 'react';
import {
  User,
  Bell,
  Smartphone,
  LogOut,
  RotateCcw,
  RefreshCw,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CURRENCY_CONFIG } from '../utils/format';

export default function ProfileScreen({ onNavigate }) {
  const {
    user,
    isDemoMode,
    isOnline,
    pendingSyncCount,
    syncNow,
    state,
    updateProfile,
    signOut,
    resetDemoData,
    clearAllData,
    showToast,
  } = useFinance();

  const [confirmClear, setConfirmClear] = useState(false);

  const [form, setForm] = useState({
    name: state.profile.name || '',
    currency: state.profile.currency || 'INR',
    monthly_income: state.profile.monthly_income || 0,
    opening_balance: state.profile.opening_balance || 0,
    monthly_budget: state.profile.monthly_budget || 0,
    daily_budget: state.profile.daily_budget || 0,
    budget_start_day: state.profile.budget_start_day || 14,
  });

  const [installPrompt, setInstallPrompt] = useState(null);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const prefs = state.profile.notification_prefs || {};

  async function handleSaveSettings(e) {
    e.preventDefault();
    await updateProfile({
      name: form.name.trim(),
      currency: form.currency,
      monthly_income: Number(form.monthly_income) || 0,
      opening_balance: Number(form.opening_balance) || 0,
      monthly_budget: Number(form.monthly_budget) || 0,
      daily_budget: Number(form.daily_budget) || 0,
      budget_start_day: Math.max(1, Math.min(31, Number(form.budget_start_day) || 14)),
    });
  }

  async function togglePref(key) {
    await updateProfile({
      notification_prefs: {
        ...prefs,
        [key]: !prefs[key],
      },
    });
  }

  async function handleInstallPWA() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice;
      setInstallPrompt(null);
    } else {
      showToast('In Chrome on Android, tap ⋮ Menu → "Add to Home screen" to install.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#11382B]">Profile & Settings</h1>
          <p className="text-xs text-zinc-500">
            {isDemoMode ? 'Interactive Demo Account' : user?.email || 'Personal Account'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          className="px-3 py-1.5 rounded-xl bg-white border border-zinc-200 text-xs font-semibold text-[#11382B] flex items-center gap-1"
        >
          <BarChart3 className="w-3.5 h-3.5" /> Reports
        </button>
      </div>

      {/* Financial Profile Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-3xl p-4.5 border border-zinc-200/70 shadow-xs space-y-3"
      >
        <h2 className="text-sm font-bold text-[#11382B] flex items-center gap-1.5">
          <User className="w-4 h-4 text-emerald-600" /> Financial Settings
        </h2>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Display Name</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-medium"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Currency</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs"
            >
              {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
                <option key={code} value={code}>
                  {cfg.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-500 mb-1">
              Cycle Start Day (1–31)
            </label>
            <input
              type="number"
              min={1}
              max={31}
              value={form.budget_start_day}
              onChange={(e) => setForm({ ...form, budget_start_day: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
              Opening Balance
            </label>
            <input
              type="number"
              step="0.01"
              value={form.opening_balance}
              onChange={(e) => setForm({ ...form, opening_balance: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
              Monthly Income
            </label>
            <input
              type="number"
              step="0.01"
              value={form.monthly_income}
              onChange={(e) => setForm({ ...form, monthly_income: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
              Monthly Budget
            </label>
            <input
              type="number"
              step="0.01"
              value={form.monthly_budget}
              onChange={(e) => setForm({ ...form, monthly_budget: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-zinc-500 mb-1">
              Daily Budget
            </label>
            <input
              type="number"
              step="0.01"
              value={form.daily_budget}
              onChange={(e) => setForm({ ...form, daily_budget: e.target.value })}
              className="w-full px-2.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-bold tabular-nums"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-[#11382B] text-white text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Save Settings
        </button>
      </form>

      {/* Notification Preferences */}
      <div className="bg-white rounded-3xl p-4.5 border border-zinc-200/70 shadow-xs space-y-2.5">
        <h2 className="text-sm font-bold text-[#11382B] flex items-center gap-1.5 mb-1">
          <Bell className="w-4 h-4 text-emerald-600" /> Notifications & Reminders
        </h2>
        {[
          { key: 'dailyBudget', label: 'Daily budget updates' },
          { key: 'monthlyLimit', label: 'Approaching monthly budget limits' },
          { key: 'subscriptions', label: 'Upcoming subscription payments' },
          { key: 'upcomingBills', label: 'Upcoming bills' },
          { key: 'goalMilestones', label: 'Savings goal milestones' },
        ].map((item) => (
          <div key={item.key} className="flex items-center justify-between py-1">
            <span className="text-xs text-zinc-700 font-medium">{item.label}</span>
            <button
              type="button"
              onClick={() => togglePref(item.key)}
              className={`w-10 h-5.5 rounded-full transition p-0.5 ${
                prefs[item.key] ? 'bg-emerald-600' : 'bg-zinc-200'
              }`}
              aria-label={`Toggle ${item.label}`}
            >
              <div
                className={`w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-transform ${
                  prefs[item.key] ? 'translate-x-4.5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      {/* PWA & Offline Sync */}
      <div className="bg-white rounded-3xl p-4.5 border border-zinc-200/70 shadow-xs space-y-2.5">
        <h2 className="text-sm font-bold text-[#11382B] flex items-center gap-1.5">
          <Smartphone className="w-4 h-4 text-emerald-600" /> Android App & Sync
        </h2>
        <div className="flex items-center justify-between text-xs text-zinc-600">
          <span>Connection Status</span>
          <span className={`font-bold ${isOnline ? 'text-emerald-700' : 'text-amber-700'}`}>
            {isOnline ? 'Online' : 'Offline Mode'}
          </span>
        </div>
        {isOnline && (
          <button
            type="button"
            onClick={syncNow}
            className="w-full py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {pendingSyncCount > 0
              ? `Sync ${pendingSyncCount} Pending Change(s)`
              : 'Sync & Refresh Cloud Data'}
          </button>
        )}
        <button
          type="button"
          onClick={handleInstallPWA}
          className="w-full py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold"
        >
          Install Project X on Home Screen
        </button>
      </div>

      {/* Account Actions */}
      <div className="space-y-2">
        {isDemoMode && (
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Reset Demo Data
          </button>
        )}

        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="w-full py-3 rounded-2xl bg-white border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Delete All Data & Start Fresh
          </button>
        ) : (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
            <p className="text-xs font-semibold text-rose-800 text-center">
              Delete all transactions, budgets, and goals? This cannot be undone.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={async () => {
                  await clearAllData();
                  setConfirmClear(false);
                }}
                className="py-2 rounded-xl bg-rose-600 text-white text-xs font-bold"
              >
                Yes, Delete All
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="py-2 rounded-xl bg-white border border-zinc-200 text-zinc-700 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={signOut}
          className="w-full py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          {isDemoMode ? 'Exit Demo & Sign In' : 'Log Out'}
        </button>
      </div>
    </div>
  );
}
