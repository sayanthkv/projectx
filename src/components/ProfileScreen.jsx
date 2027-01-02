import React, { useState } from 'react';
import {
  Calendar,
  Download,
  LogOut,
  RotateCcw,
  RefreshCw,
  CheckCircle2,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CURRENCY_CONFIG, getBudgetPeriod } from '../utils/format';
import { exportTransactionsCSV } from '../utils/csv';
import { useModalBackHandler } from '../utils/backNavigation';
import CycleCalendarPicker from './CycleCalendarPicker';

export default function ProfileScreen() {
  const {
    user,
    isOnline,
    pendingSyncCount,
    syncNow,
    state,
    smartBudget,
    updateProfile,
    signOut,
    clearAllData,
    hasPin,
    setAppPin,
    removeAppPin,
    lockAppNow,
  } = useFinance();

  const [pinInput, setPinInput] = useState('');
  const [showPinSetup, setShowPinSetup] = useState(false);

  const defaultPeriod = getBudgetPeriod(new Date(), state.profile.budget_start_day || 14);

  const [form, setForm] = useState({
    name: state.profile.name || '',
    currency: state.profile.currency || 'INR',
    monthly_income: state.profile.monthly_income ?? 0,
    opening_balance: state.profile.opening_balance ?? 0,
    monthly_budget: state.profile.monthly_budget ?? 0,
    daily_budget: state.profile.daily_budget ?? 0,
    budget_start_day: state.profile.budget_start_day || 14,
    cycle_mode:
      state.profile.cycle_start_date && state.profile.cycle_end_date ? 'custom' : 'recurring',
    cycle_start_date: state.profile.cycle_start_date || defaultPeriod.startISO,
    cycle_end_date: state.profile.cycle_end_date || defaultPeriod.endISO,
  });

  const [showCalendar, setShowCalendar] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useModalBackHandler(showCalendar, () => setShowCalendar(false));
  useModalBackHandler(confirmClear, () => setConfirmClear(false));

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
      cycle_start_date: form.cycle_mode === 'custom' ? form.cycle_start_date : null,
      cycle_end_date: form.cycle_mode === 'custom' ? form.cycle_end_date : null,
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-zinc-900">Settings</h1>
        <p className="text-xs text-zinc-500">{user?.email || 'Personal Account'}</p>
      </div>

      {/* Budget, Balance & Cycle Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-3xl p-4.5 border border-zinc-200/80 shadow-xs space-y-3"
      >
        <h2 className="text-sm font-bold text-zinc-900">Budget & Account Setup</h2>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs font-medium text-zinc-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">Currency</label>
            <select
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs text-zinc-900"
            >
              {Object.entries(CURRENCY_CONFIG).map(([code, cfg]) => (
                <option key={code} value={code}>
                  {cfg.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
              Opening Balance
            </label>
            <input
              type="number"
              step="0.01"
              value={form.opening_balance}
              onChange={(e) => setForm({ ...form, opening_balance: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs font-bold tabular-nums text-zinc-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
              Monthly Income
            </label>
            <input
              type="number"
              step="0.01"
              value={form.monthly_income}
              onChange={(e) => setForm({ ...form, monthly_income: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs font-bold tabular-nums text-zinc-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
              Monthly Budget
            </label>
            <input
              type="number"
              step="0.01"
              value={form.monthly_budget}
              onChange={(e) => setForm({ ...form, monthly_budget: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs font-bold tabular-nums text-zinc-900"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
              Daily Budget
            </label>
            <input
              type="number"
              step="0.01"
              value={form.daily_budget}
              onChange={(e) => setForm({ ...form, daily_budget: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs font-bold tabular-nums text-zinc-900"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
            Monthly Cycle Dates
          </label>
          <button
            type="button"
            onClick={() => setShowCalendar((v) => !v)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs font-semibold text-zinc-800 flex items-center justify-between"
          >
            <span>
              {form.cycle_mode === 'custom'
                ? `${form.cycle_start_date} to ${form.cycle_end_date}`
                : `Repeats every month on Day ${form.budget_start_day}`}
            </span>
            <Calendar className="w-4 h-4 text-zinc-900" />
          </button>
        </div>

        {showCalendar && (
          <div className="space-y-2 animate-fade-up">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-100 rounded-xl">
              <button
                type="button"
                onClick={() => setForm({ ...form, cycle_mode: 'recurring' })}
                className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                  form.cycle_mode === 'recurring' ? 'bg-white text-zinc-900 shadow-2xs' : 'text-zinc-500'
                }`}
              >
                Recurring Day
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, cycle_mode: 'custom' })}
                className={`py-1.5 text-xs font-semibold rounded-lg transition ${
                  form.cycle_mode === 'custom' ? 'bg-white text-zinc-900 shadow-2xs' : 'text-zinc-500'
                }`}
              >
                Custom Dates
              </button>
            </div>
            <CycleCalendarPicker
              mode={form.cycle_mode}
              startDay={form.budget_start_day}
              onSelectStartDay={(day) => setForm({ ...form, budget_start_day: day })}
              customStart={form.cycle_start_date}
              customEnd={form.cycle_end_date}
              onSelectCustomRange={(start, end) =>
                setForm({ ...form, cycle_start_date: start, cycle_end_date: end })
              }
            />
          </div>
        )}

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm shadow-zinc-950/20"
        >
          <CheckCircle2 className="w-4 h-4" /> Save Changes
        </button>
      </form>

      {/* Sync & Export */}
      <div className="bg-white rounded-3xl p-4 border border-zinc-200/80 shadow-xs grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={syncNow}
          disabled={!isOnline}
          className="py-2.5 px-3 rounded-xl bg-sky-50 text-sky-700 border border-sky-200/70 text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {pendingSyncCount > 0 ? `Sync (${pendingSyncCount})` : 'Sync Cloud'}
        </button>
        <button
          type="button"
          onClick={() =>
            exportTransactionsCSV(
              state.transactions,
              `project-x-${smartBudget.period.startISO}.csv`
            )
          }
          className="py-2.5 px-3 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-zinc-800 text-xs font-semibold flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" /> Export CSV
        </button>
      </div>

      {/* Security & 4-Digit App PIN Lock */}
      <div className="bg-white rounded-3xl p-4 border border-zinc-200/80 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-zinc-900" />
            <span className="text-xs font-bold text-zinc-900">App PIN Lock</span>
          </div>
          {hasPin ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={lockAppNow}
                className="px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-900 text-[11px] font-semibold flex items-center gap-1"
              >
                <Lock className="w-3 h-3" /> Lock Now
              </button>
              <button
                type="button"
                onClick={removeAppPin}
                className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 text-[11px] font-semibold"
              >
                Remove
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowPinSetup((v) => !v)}
              className="px-3 py-1 rounded-lg bg-zinc-100 text-zinc-900 text-[11px] font-semibold"
            >
              Set 4-Digit PIN
            </button>
          )}
        </div>

        {showPinSetup && !hasPin && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!/^\d{4}$/.test(pinInput)) return;
              await setAppPin(pinInput);
              setPinInput('');
              setShowPinSetup(false);
            }}
            className="flex gap-2 pt-1"
          >
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              pattern="\d{4}"
              required
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="Enter 4-digit PIN"
              className="flex-1 px-3 py-2 rounded-xl bg-[#F5F5F7] border border-zinc-200 text-xs font-bold tracking-widest text-zinc-900"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-zinc-950 text-white text-xs font-semibold"
            >
              Save PIN
            </button>
          </form>
        )}
      </div>

      {/* Reset & Logout */}
      <div className="space-y-2">
        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="w-full py-3 rounded-2xl bg-white border border-rose-200 text-rose-600 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Delete All Data & Start Fresh
          </button>
        ) : (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
            <p className="text-xs font-semibold text-rose-700 text-center">
              Delete all transactions, budgets, and goals?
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
                className="py-2 rounded-xl bg-white border border-rose-200 text-zinc-700 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={signOut}
          className="w-full py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" /> Log Out
        </button>
      </div>
    </div>
  );
}
